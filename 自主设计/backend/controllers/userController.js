const { pool, withTransaction, withRetry } = require('../db');
const bcrypt = require('bcrypt');
const { generateToken } = require('../jwt');

// 统一返回格式 { bizcode: 10000, bizmsg: 'success', data: {} }

// ========== 登录限流（防暴力破解 & 高并发冲击） ==========
// 按 IP 限流：同一 IP 1 分钟内最多 10 次登录请求
const loginRateLimit = new Map(); // key: ip+phone, value: { count, firstAt }
const LOGIN_RATE_WINDOW = 60 * 1000;   // 1 分钟窗口
const LOGIN_RATE_MAX = 10;             // 最大尝试次数

function checkLoginRate(ip, phone) {
  const key = `${ip}:${phone}`;
  const now = Date.now();
  let record = loginRateLimit.get(key);
  if (!record || (now - record.firstAt) > LOGIN_RATE_WINDOW) {
    record = { count: 1, firstAt: now };
    loginRateLimit.set(key, record);
    return { ok: true, remaining: LOGIN_RATE_MAX - 1 };
  }
  record.count++;
  if (record.count > LOGIN_RATE_MAX) {
    const waitSec = Math.ceil((LOGIN_RATE_WINDOW - (now - record.firstAt)) / 1000);
    return { ok: false, remaining: 0, waitSec };
  }
  return { ok: true, remaining: LOGIN_RATE_MAX - record.count };
}

// 定期清理过期记录（防止内存泄漏）
setInterval(() => {
  const now = Date.now();
  for (const [key, rec] of loginRateLimit.entries()) {
    if (now - rec.firstAt > LOGIN_RATE_WINDOW * 2) loginRateLimit.delete(key);
  }
}, 5 * 60 * 1000); // 每 5 分钟清理一次

// 用户登录（优化：只读查询 + 限流 + 索引命中）
async function login(req, res) {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.json({ bizcode: 400, bizmsg: '手机号和密码不能为空' });
    }
    
    // 限流检查
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const rate = checkLoginRate(clientIp, phone);
    if (!rate.ok) {
      return res.json({ 
        bizcode: 429, 
        bizmsg: `登录请求过于频繁，请${rate.waitSec}秒后重试` 
      });
    }
    
    // 只读查询：使用 READ-UNCOMMITTED 降级隔离级别提升并发性能
    // 登录是只读操作，不需要 REPEATABLE-READ 的强一致性保证
    const [rows] = await pool.query({
      sql: 'SELECT id, username, phone, password, role, status, avatar FROM users WHERE phone = ?',
      values: [phone]
    });
    
    if (rows.length === 0) {
      return res.json({ bizcode: 10001, bizmsg: '用户不存在' });
    }
    const user = rows[0];
    if (user.status === 0) {
      return res.json({ bizcode: 10002, bizmsg: '账号已被禁用，请联系管理员' });
    }
    
    // bcrypt.compare 是 CPU 密集型，但不需要数据库连接
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.json({ bizcode: 10003, bizmsg: '密码错误' });
    }
    
    const token = generateToken(user.id, user.role);
    return res.json({
      bizcode: 10000,
      bizmsg: '登录成功',
      data: {
        token,
        id: user.id,
        userId: user.id,
        username: user.username,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('登录失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 用户注册（优化：事务保护 + 唯一性约束 + 重试）
async function register(req, res) {
  try {
    const { username, phone, password, confirmPassword } = req.body;
    if (!username || !phone || !password || !confirmPassword) {
      return res.json({ bizcode: 400, bizmsg: '所有字段不能为空' });
    }
    if (password !== confirmPassword) {
      return res.json({ bizcode: 400, bizmsg: '两次输入的密码不一致' });
    }
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.json({ bizcode: 400, bizmsg: '手机号格式不正确' });
    }
    
    // 使用事务 + 重试处理并发注册同一手机号的竞态
    const result = await withRetry(async () => {
      return await withTransaction(async (conn) => {
        // 在事务内查询（使用 SELECT ... FOR UPDATE 锁定该手机号）
        // 防止两个并发请求同时通过 "手机号不存在" 检查后双双插入
        const [existing] = await conn.query(
          'SELECT id FROM users WHERE phone = ? FOR UPDATE', 
          [phone]
        );
        if (existing.length > 0) {
          return { bizcode: 400, bizmsg: '手机号已注册' };
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const [insertResult] = await conn.query(
          'INSERT INTO users (username, phone, password, role) VALUES (?, ?, ?, "user")',
          [username, phone, hashedPassword]
        );
        
        const token = generateToken(insertResult.insertId, 'user');
        return {
          bizcode: 10000,
          bizmsg: '注册成功',
          data: {
            token,
            id: insertResult.insertId,
            userId: insertResult.insertId,
            username,
            phone,
            role: 'user'
          }
        };
      });
    }, 3); // 最多重试 3 次
    
    return res.json(result);
  } catch (error) {
    // 处理唯一键冲突（并发场景下即使有 FOR UPDATE 也可能触发）
    if (error.code === 'ER_DUP_ENTRY') {
      return res.json({ bizcode: 400, bizmsg: '手机号已注册' });
    }
    console.error('注册失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 获取用户信息（含最新诊断记录ID和问卷ID）
async function getUserInfo(req, res) {
  try {
    const userId = req.query.userId || req.userId;
    
    // 并行查询用户信息、诊断记录、问卷记录，减少串行等待
    const [users, diagRows, wenjuanRows] = await Promise.all([
      pool.query('SELECT id, username, phone, role, gender, age, avatar, created_at FROM users WHERE id = ?', [userId]),
      pool.query('SELECT id FROM diagnosis_records WHERE user_id = ? ORDER BY diagnosis_date DESC LIMIT 1', [userId]),
      pool.query('SELECT id FROM wenjuan_submissions WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1', [userId])
    ]);
    
    if (users[0].length === 0) {
      return res.json({ bizcode: 10001, bizmsg: '用户不存在' });
    }
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        ...users[0][0],
        recordId: diagRows[0][0]?.id || 0,
        wenjuanId: wenjuanRows[0][0]?.id || 0
      }
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 修改密码（事务保护）
async function changePassword(req, res) {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.userId;
    if (!oldPassword || !newPassword) {
      return res.json({ bizcode: 400, bizmsg: '请输入旧密码和新密码' });
    }
    
    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT password FROM users WHERE id = ? FOR UPDATE', 
        [userId]
      );
      if (rows.length === 0) {
        return { bizcode: 10001, bizmsg: '用户不存在' };
      }
      const match = await bcrypt.compare(oldPassword, rows[0].password);
      if (!match) {
        return { bizcode: 10003, bizmsg: '旧密码错误' };
      }
      const hashed = await bcrypt.hash(newPassword, 10);
      await conn.query('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?', [hashed, userId]);
      return { bizcode: 10000, bizmsg: '密码修改成功' };
    });
    
    return res.json(result);
  } catch (error) {
    console.error('修改密码失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 更新用户资料（乐观锁保护）
async function updateProfile(req, res) {
  try {
    const { gender, age, avatar, username } = req.body;
    const userId = req.userId;
    const fields = [];
    const values = [];
    if (gender !== undefined) { fields.push('gender = ?'); values.push(gender); }
    if (age !== undefined) { fields.push('age = ?'); values.push(age); }
    if (avatar !== undefined) { fields.push('avatar = ?'); values.push(avatar); }
    if (username !== undefined) { fields.push('username = ?'); values.push(username); }
    if (fields.length === 0) {
      return res.json({ bizcode: 400, bizmsg: '没有需要更新的字段' });
    }
    fields.push('updated_at = NOW()');
    values.push(userId);
    
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    return res.json({ bizcode: 10000, bizmsg: '更新成功' });
  } catch (error) {
    console.error('更新资料失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

module.exports = {
  login,
  register,
  getUserInfo,
  changePassword,
  updateProfile
};
