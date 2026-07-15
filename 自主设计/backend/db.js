const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');

dotenv.config();

// ========== 连接池配置优化 ==========
// 针对多用户并发场景优化：
// - connectionLimit: 提升到 20，支持更多并发连接
// - waitForConnections: true（超过限制时排队等待）
// - queueLimit: 100（排队上限，防止瞬时洪峰压垮数据库）
// - connectTimeout: 10s（连接超时）
// - enableKeepAlive: true（保持长连接，减少握手开销）
// - keepAliveInitialDelay: 10000（10s 后开始 keepalive）

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '000595',
  database: process.env.DB_NAME || 'tongue_diagnosis',
  waitForConnections: true,
  connectionLimit: 20,            // 提升 from 10 → 20
  queueLimit: 100,                // 排队上限
  connectTimeout: 10000,          // 10s 连接超时
  enableKeepAlive: true,          // 长连接保活
  keepAliveInitialDelay: 10000,   // 10s 后开始 keepalive
  charset: 'utf8mb4',
  // 事务默认隔离级别（MySQL 默认 REPEATABLE-READ，适合多用户并发）
  // 对于"登录"这种只读场景，可在具体查询中显式指定 READ-UNCOMMITTED 降级以提升并发
});

// ========== 连接池监控 ==========
let stats = {
  totalAcquired: 0,
  totalReleased: 0,
  totalErrors: 0,
  currentInUse: 0,
  peakInUse: 0,
  lastError: null,
  lastErrorAt: null
};

// 原始 pool.query 的包装：统计使用情况
const _origQuery = pool.query.bind(pool);
pool.query = function (...args) {
  stats.totalAcquired++;
  stats.currentInUse++;
  if (stats.currentInUse > stats.peakInUse) stats.peakInUse = stats.currentInUse;
  
  const promise = _origQuery(...args);
  // 无论成功或失败都释放计数
  promise.then(() => {
    stats.currentInUse--;
    stats.totalReleased++;
  }).catch((err) => {
    stats.currentInUse--;
    stats.totalReleased++;
    stats.totalErrors++;
    stats.lastError = err.message;
    stats.lastErrorAt = new Date().toISOString();
  });
  return promise;
};

// 原始 pool.execute 的包装
const _origExecute = pool.execute.bind(pool);
pool.execute = function (...args) {
  stats.totalAcquired++;
  stats.currentInUse++;
  if (stats.currentInUse > stats.peakInUse) stats.peakInUse = stats.currentInUse;
  
  const promise = _origExecute(...args);
  promise.then(() => {
    stats.currentInUse--;
    stats.totalReleased++;
  }).catch((err) => {
    stats.currentInUse--;
    stats.totalReleased++;
    stats.totalErrors++;
    stats.lastError = err.message;
    stats.lastErrorAt = new Date().toISOString();
  });
  return promise;
};

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('[DB] 数据库连接成功');
    connection.release();
  } catch (error) {
    console.error('[DB] 数据库连接失败:', error.message);
    throw error;
  }
}

// 获取连接池统计信息（供管理员监控接口使用）
function getPoolStats() {
  return {
    ...stats,
    config: {
      connectionLimit: 20,
      queueLimit: 100,
      waitForConnections: true
    },
    poolInfo: {
      // mysql2 内部的 pool 大小信息（通过 _allConnections.length 等获取）
      _allConnections: pool.pool._allConnections ? pool.pool._allConnections.length : -1,
      _freeConnections: pool.pool._freeConnections ? pool.pool._freeConnections.length : -1,
      _connectionQueue: pool.pool._connectionQueue ? pool.pool._connectionQueue.length : -1
    }
  };
}

// 重置统计
function resetStats() {
  stats = {
    totalAcquired: 0,
    totalReleased: 0,
    totalErrors: 0,
    currentInUse: 0,
    peakInUse: 0,
    lastError: null,
    lastErrorAt: null
  };
}

// ========== 事务辅助函数 ==========
// 在多用户并发场景下，关键写操作（如诊断记录入库、用户注册）应使用事务
// 事务自动提交/回滚，避免连接泄漏

async function withTransaction(callback) {
  const conn = await pool.getConnection();
  stats.currentInUse++;
  if (stats.currentInUse > stats.peakInUse) stats.peakInUse = stats.currentInUse;
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    stats.totalAcquired++;
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch (e) { /* ignore */ }
    stats.totalErrors++;
    stats.lastError = err.message;
    stats.lastErrorAt = new Date().toISOString();
    throw err;
  } finally {
    stats.currentInUse--;
    stats.totalReleased++;
    conn.release();
  }
}

// ========== 乐观重试（处理瞬时死锁） ==========
// 在 REPEATABLE-READ 隔离级别下，多个并发事务可能产生死锁
// 该函数自动重试 N 次，适合幂等性较高的写操作

async function withRetry(fn, maxRetries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      // MySQL 死锁错误码: 1213 (ER_LOCK_DEADLOCK)
      // 锁等待超时: 1205 (ER_LOCK_WAIT_TIMEOUT)
      const isRetryable = err.code === 'ER_LOCK_DEADLOCK' || err.code === 'ER_LOCK_WAIT_TIMEOUT';
      if (!isRetryable || attempt === maxRetries) throw err;
      // 指数退避: 50ms, 100ms, 200ms...
      const backoff = 50 * Math.pow(2, attempt - 1);
      await new Promise(r => setTimeout(r, backoff));
      console.warn(`[DB] 第 ${attempt} 次重试 (错误: ${err.code})，等待 ${backoff}ms`);
    }
  }
  throw lastError;
}

module.exports = {
  pool,
  testConnection,
  getPoolStats,
  resetStats,
  withTransaction,
  withRetry
};
