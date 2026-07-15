const { pool, getPoolStats, resetStats } = require('../db');

// 管理员：获取所有用户列表
async function getUsers(req, res) {
  try {
    const { page = 1, limit = 20, keyword = '', role = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) {
      where += ' AND (username LIKE ? OR phone LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (role) {
      where += ' AND role = ?';
      params.push(role);
    }
    
    const [totalResult] = await pool.query(`SELECT COUNT(*) as total FROM users ${where}`, params);
    const [users] = await pool.query(
      `SELECT id, username, phone, role, gender, age, avatar, status, created_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    
    // 为每个用户获取诊断次数和问卷次数
    for (const u of users) {
      const [diagCount] = await pool.query('SELECT COUNT(*) as c FROM diagnosis_records WHERE user_id = ?', [u.id]);
      const [wenjuanCount] = await pool.query('SELECT COUNT(*) as c FROM wenjuan_submissions WHERE user_id = ?', [u.id]);
      u.diagnosisCount = diagCount[0].c;
      u.wenjuanCount = wenjuanCount[0].c;
    }
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        list: users,
        total: totalResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取单个用户详情
async function getUserDetail(req, res) {
  try {
    const userId = req.params.id;
    const [users] = await pool.query('SELECT id, username, phone, role, gender, age, avatar, status, created_at FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.json({ bizcode: 10004, bizmsg: '用户不存在' });
    }
    return res.json({ bizcode: 10000, bizmsg: 'success', data: users[0] });
  } catch (error) {
    console.error('获取用户详情失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：更新用户状态
async function updateUserStatus(req, res) {
  try {
    const { userId, status } = req.body;
    if (userId === undefined || status === undefined) {
      return res.json({ bizcode: 400, bizmsg: '参数缺失' });
    }
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, userId]);
    
    // 记录日志
    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, detail) VALUES (?, ?, ?, ?, ?)',
      [req.userId, 'update_user_status', 'user', userId, `修改用户状态为${status ? '启用' : '禁用'}`]
    );
    
    return res.json({ bizcode: 10000, bizmsg: '更新成功' });
  } catch (error) {
    console.error('更新用户状态失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：删除用户
async function deleteUser(req, res) {
  try {
    const userId = req.params.id;
    if (userId == req.userId) {
      return res.json({ bizcode: 400, bizmsg: '不能删除自己' });
    }
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, detail) VALUES (?, ?, ?, ?, ?)',
      [req.userId, 'delete_user', 'user', userId, '删除用户']
    );
    return res.json({ bizcode: 10000, bizmsg: '删除成功' });
  } catch (error) {
    console.error('删除用户失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取所有诊断记录
async function getAllDiagnosisRecords(req, res) {
  try {
    const { page = 1, limit = 20, userId = '', recordType = '', startDate = '', endDate = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let where = 'WHERE 1=1';
    const params = [];
    if (userId) {
      where += ' AND dr.user_id = ?';
      params.push(parseInt(userId));
    }
    if (recordType) {
      where += ' AND dr.record_type = ?';
      params.push(recordType);
    }
    if (startDate) {
      where += ' AND dr.diagnosis_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      where += ' AND dr.diagnosis_date <= ?';
      params.push(endDate + ' 23:59:59');
    }
    
    const [totalResult] = await pool.query(
      `SELECT COUNT(*) as total FROM diagnosis_records dr ${where}`,
      params
    );
    const [records] = await pool.query(
      `SELECT dr.id, dr.user_id, dr.record_type, dr.image_path, dr.gender, dr.age, dr.score, dr.physique_name, dr.main_result, dr.diagnosis_date, dr.status, u.username, u.phone FROM diagnosis_records dr LEFT JOIN users u ON dr.user_id = u.id ${where} ORDER BY dr.diagnosis_date DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        list: records,
        total: totalResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取诊断记录列表失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取所有问卷记录
async function getAllWenjuanRecords(req, res) {
  try {
    const { page = 1, limit = 20, userId = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let where = 'WHERE 1=1';
    const params = [];
    if (userId) {
      where += ' AND ws.user_id = ?';
      params.push(parseInt(userId));
    }
    
    const [totalResult] = await pool.query(`SELECT COUNT(*) as total FROM wenjuan_submissions ws ${where}`, params);
    const [records] = await pool.query(
      `SELECT ws.id, ws.user_id, ws.gender, ws.age, ws.body_main, ws.body_sub, ws.submitted_at, u.username, u.phone FROM wenjuan_submissions ws LEFT JOIN users u ON ws.user_id = u.id ${where} ORDER BY ws.submitted_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        list: records,
        total: totalResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取问卷记录列表失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取数据分析统计
async function getStatistics(req, res) {
  try {
    // 用户总数
    const [userCount] = await pool.query('SELECT COUNT(*) as total FROM users WHERE role = "user"');
    
    // 今日新增用户
    const [todayUsers] = await pool.query('SELECT COUNT(*) as total FROM users WHERE DATE(created_at) = CURDATE() AND role = "user"');
    
    // 诊断总数
    const [diagCount] = await pool.query('SELECT COUNT(*) as total FROM diagnosis_records');
    
    // 今日诊断数
    const [todayDiag] = await pool.query('SELECT COUNT(*) as total FROM diagnosis_records WHERE DATE(diagnosis_date) = CURDATE()');
    
    // 问卷总数
    const [wenjuanCount] = await pool.query('SELECT COUNT(*) as total FROM wenjuan_submissions');
    
    // 体质分布
    const [physiqueDist] = await pool.query(`
      SELECT physique_name, COUNT(*) as count 
      FROM diagnosis_records 
      WHERE physique_name IS NOT NULL AND physique_name != '' 
      GROUP BY physique_name 
      ORDER BY count DESC
    `);
    
    // 最近7天诊断趋势
    const [trend] = await pool.query(`
      SELECT DATE(diagnosis_date) as date, COUNT(*) as count 
      FROM diagnosis_records 
      WHERE diagnosis_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) 
      GROUP BY DATE(diagnosis_date) 
      ORDER BY date ASC
    `);
    
    // 性别分布
    const [genderDist] = await pool.query(`
      SELECT gender, COUNT(*) as count 
      FROM diagnosis_records 
      WHERE gender IS NOT NULL 
      GROUP BY gender
    `);
    
    // 年龄段分布
    const [ageDist] = await pool.query(`
      SELECT 
        CASE 
          WHEN age < 18 THEN '未成年'
          WHEN age BETWEEN 18 AND 30 THEN '18-30岁'
          WHEN age BETWEEN 31 AND 45 THEN '31-45岁'
          WHEN age BETWEEN 46 AND 60 THEN '46-60岁'
          WHEN age > 60 THEN '60岁以上'
        END as age_group,
        COUNT(*) as count
      FROM diagnosis_records 
      WHERE age IS NOT NULL 
      GROUP BY age_group
    `);
    
    // 问卷体质分布
    const [wenjuanPhysique] = await pool.query(`
      SELECT body_main as physique, COUNT(*) as count 
      FROM wenjuan_submissions 
      WHERE body_main IS NOT NULL AND body_main != ''
      GROUP BY body_main 
      ORDER BY count DESC
    `);
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        userTotal: userCount[0].total,
        todayNewUsers: todayUsers[0].total,
        diagnosisTotal: diagCount[0].total,
        todayDiagnosis: todayDiag[0].total,
        wenjuanTotal: wenjuanCount[0].total,
        physiqueDistribution: physiqueDist,
        wenjuanPhysiqueDistribution: wenjuanPhysique,
        diagnosisTrend: trend,
        genderDistribution: genderDist,
        ageDistribution: ageDist
      }
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：添加医生备注
async function addDoctorNotes(req, res) {
  try {
    const { recordId, notes } = req.body;
    if (!recordId || notes === undefined) {
      return res.json({ bizcode: 400, bizmsg: '参数缺失' });
    }
    await pool.query('UPDATE diagnosis_records SET doctor_notes = ?, status = "reviewed" WHERE id = ?', [notes, recordId]);
    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, detail) VALUES (?, ?, ?, ?, ?)',
      [req.userId, 'add_doctor_notes', 'diagnosis_record', recordId, notes]
    );
    return res.json({ bizcode: 10000, bizmsg: '备注添加成功' });
  } catch (error) {
    console.error('添加医生备注失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取操作日志
async function getAdminLogs(req, res) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM admin_logs');
    const [logs] = await pool.query(
      `SELECT al.*, u.username as admin_name FROM admin_logs al LEFT JOIN users u ON al.admin_id = u.id ORDER BY al.created_at DESC LIMIT ? OFFSET ?`,
      [parseInt(limit), offset]
    );
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        list: logs,
        total: totalResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取操作日志失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：获取数据库连接池状态（并发监控）
async function getPoolStatus(req, res) {
  try {
    const stats = getPoolStats();
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: stats
    });
  } catch (error) {
    console.error('获取连接池状态失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 管理员：重置连接池统计
async function resetPoolStats(req, res) {
  try {
    resetStats();
    return res.json({ bizcode: 10000, bizmsg: '统计已重置' });
  } catch (error) {
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

module.exports = {
  getUsers,
  getUserDetail,
  updateUserStatus,
  deleteUser,
  getAllDiagnosisRecords,
  getAllWenjuanRecords,
  getStatistics,
  addDoctorNotes,
  getAdminLogs,
  getPoolStatus,
  resetPoolStats
};
