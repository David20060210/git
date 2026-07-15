// 完整本地运行测试 - 覆盖所有核心场景
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const BASE = 'http://localhost:8990';
let pass = 0, fail = 0;
const results = [];

async function api(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  try {
    const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return await res.json();
  } catch (e) {
    return { bizcode: -1, bizmsg: e.message };
  }
}

function check(name, ok, detail = '') {
  if (ok) { pass++; results.push(`  ✓ ${name} ${detail}`); }
  else { fail++; results.push(`  ✗ ${name} ${detail}`); }
}

async function main() {
  console.log('========================================');
  console.log('  中医智能诊断系统 - 本地运行测试');
  console.log('========================================\n');

  // ========== 0. 清理测试数据 ==========
  console.log('[0] 清理测试数据...');
  const pool = mysql.createPool({
    host: 'localhost', user: 'root', password: '000595',
    database: 'tongue_diagnosis', charset: 'utf8mb4'
  });
  await pool.query("DELETE FROM users WHERE phone LIKE '139%'");
  await pool.query("DELETE FROM diagnosis_records WHERE user_id > 1");
  await pool.query("DELETE FROM diagnosis_results");
  await pool.query("DELETE FROM wenjuan_submissions");
  await pool.query("DELETE FROM admin_logs");
  await pool.query("ALTER TABLE users AUTO_INCREMENT = 2");
  console.log('  已清理\n');

  // ========== 1. 健康检查 ==========
  console.log('[1] 健康检查...');
  let res = await api('GET', '/health');
  check('健康检查', res.status === 'ok', `→ ${res.status || 'N/A'}`);

  // ========== 2. 管理员登录 ==========
  console.log('[2] 管理员登录...');
  res = await api('POST', '/tongue/user/login', { phone: '13800000000', password: 'admin123' });
  check('管理员登录', res.bizcode === 10000, `→ ${res.bizmsg}`);
  const adminToken = res.data?.token;
  check('返回admin角色', res.data?.role === 'admin', `→ role=${res.data?.role}`);

  // ========== 3. 普通用户注册 ==========
  console.log('[3] 普通用户注册...');
  res = await api('POST', '/tongue/user/register', {
    username: '张三', phone: '13900001111', password: '123456', confirmPassword: '123456'
  });
  check('用户注册', res.bizcode === 10000, `→ ${res.bizmsg}`);
  check('返回user角色', res.data?.role === 'user', `→ role=${res.data?.role}`);

  // 重复注册应失败
  res = await api('POST', '/tongue/user/register', {
    username: '张三', phone: '13900001111', password: '123456', confirmPassword: '123456'
  });
  check('重复注册拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  // ========== 4. 普通用户登录 ==========
  console.log('[4] 普通用户登录...');
  res = await api('POST', '/tongue/user/login', { phone: '13900001111', password: '123456' });
  check('用户登录', res.bizcode === 10000, `→ ${res.bizmsg}`);
  const userToken = res.data?.token;

  // 错误密码
  res = await api('POST', '/tongue/user/login', { phone: '13900001111', password: 'wrong' });
  check('错误密码拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  // ========== 5. 用户信息 ==========
  console.log('[5] 用户信息管理...');
  res = await api('GET', '/tongue/user/userInfo', null, userToken);
  check('获取用户信息', res.bizcode === 10000, `→ ${res.data?.username || 'N/A'}`);

  // 更新资料
  res = await api('POST', '/tongue/user/updateProfile', {
    username: '张三丰', gender: '男', age: 28
  }, userToken);
  check('更新资料', res.bizcode === 10000, `→ ${res.bizmsg}`);

  // 修改密码
  res = await api('POST', '/tongue/user/changePassword', {
    oldPassword: '123456', newPassword: '654321'
  }, userToken);
  check('修改密码', res.bizcode === 10000, `→ ${res.bizmsg}`);

  // 用新密码登录
  res = await api('POST', '/tongue/user/login', { phone: '13900001111', password: '654321' });
  check('新密码登录', res.bizcode === 10000, `→ ${res.bizmsg}`);
  const newUserToken = res.data?.token;

  // ========== 6. 问卷流程 ==========
  console.log('[6] 问卷流程...');
  res = await api('POST', '/wenjuan/template/list', {}, newUserToken);
  check('获取问卷模板', res.bizcode === 10000 && res.data?.length === 33, `→ ${res.data?.length || 0}题`);
  const templates = res.data;

  // 提交问卷
  const answers = templates.map((t, i) => ({
    id: t.id,
    selectedOption: ['没有', '很少', '有时', '经常', '总是'][i % 5]
  }));
  res = await api('POST', '/tongue/wenjuan/submit', {
    gender: '男', age: 28, wenjuanTemplates: answers, userId: 2
  }, newUserToken);
  check('提交问卷', res.bizcode === 10000, `→ 体质:${res.data?.bodyMain || 'N/A'}`);
  const wenjuanId = res.data?.id;

  // 查询问卷结果
  res = await api('GET', '/tongue/wenjuan/result?id=' + wenjuanId, null, newUserToken);
  check('查询问卷结果', res.bizcode === 10000, `→ ${res.data?.bodyMain || 'N/A'}`);

  // ========== 7. 舌诊流程 ==========
  console.log('[7] 舌诊流程...');
  res = await api('POST', '/tongue/ai/startDetection', {
    age: 28, gender: '男',
    tfImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    ffImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    tbImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='
  }, newUserToken);
  check('AI舌诊分析', res.bizcode === 10000, `→ 体质:${res.data?.physique_name}, 评分:${res.data?.score}`);
  const recordId = res.data?.id;

  // 诊断详情
  res = await api('GET', '/tongue/ai/detectionInfo?recordId=' + recordId, null, newUserToken);
  check('诊断详情', res.bizcode === 10000, `→ 特征数:${res.data?.features?.length || 0}`);

  // 诊断历史
  res = await api('GET', '/tongue/diagnosis/history?page=1&limit=10', null, newUserToken);
  check('诊断历史', res.bizcode === 10000, `→ ${res.data?.total || 0}条`);

  // ========== 8. 管理员功能 ==========
  console.log('[8] 管理员功能...');

  // 非管理员访问应被拒
  res = await api('GET', '/admin/users', null, newUserToken);
  check('非管理员拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  // 用户列表
  res = await api('GET', '/admin/users?page=1&limit=10', null, adminToken);
  check('用户列表', res.bizcode === 10000, `→ ${res.data?.total || 0}个用户`);

  // 用户详情
  res = await api('GET', '/admin/users/2', null, adminToken);
  check('用户详情', res.bizcode === 10000, `→ ${res.data?.username || 'N/A'}`);

  // 数据统计
  res = await api('GET', '/admin/statistics', null, adminToken);
  check('数据统计', res.bizcode === 10000, `→ 用户:${res.data?.userTotal}, 诊断:${res.data?.diagnosisTotal}, 问卷:${res.data?.wenjuanTotal}`);

  // 诊疗记录列表
  res = await api('GET', '/admin/diagnosis?page=1&limit=10', null, adminToken);
  check('诊疗记录', res.bizcode === 10000, `→ ${res.data?.total || 0}条`);

  // 添加医生备注
  res = await api('POST', '/admin/diagnosis/notes', {
    recordId: recordId, notes: '建议健脾养胃，避免生冷食物，规律作息'
  }, adminToken);
  check('医生备注', res.bizcode === 10000, `→ ${res.bizmsg}`);

  // 问卷记录
  res = await api('GET', '/admin/wenjuan?page=1&limit=10', null, adminToken);
  check('问卷记录', res.bizcode === 10000, `→ ${res.data?.total || 0}条`);

  // 禁用用户
  res = await api('POST', '/admin/users/updateStatus', { userId: 2, status: 0 }, adminToken);
  check('禁用用户', res.bizcode === 10000, `→ ${res.bizmsg}`);

  // 启用用户
  res = await api('POST', '/admin/users/updateStatus', { userId: 2, status: 1 }, adminToken);
  check('启用用户', res.bizcode === 10000, `→ ${res.bizmsg}`);

  // 操作日志
  res = await api('GET', '/admin/logs?page=1&limit=10', null, adminToken);
  check('操作日志', res.bizcode === 10000, `→ ${res.data?.total || 0}条`);

  // ========== 9. 无Token访问 ==========
  console.log('[9] 安全验证...');
  res = await api('GET', '/tongue/user/userInfo');
  check('无Token拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  res = await api('GET', '/admin/users');
  check('无Token管理员拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  // ========== 10. 边界测试 ==========
  console.log('[10] 边界测试...');

  // 不存在的用户
  res = await api('POST', '/tongue/user/login', { phone: '13999999999', password: '123' });
  check('不存在用户拦截', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  // 不存在的诊断记录
  res = await api('GET', '/tongue/ai/detectionInfo?recordId=99999', null, newUserToken);
  check('不存在记录处理', res.bizcode !== 10000 || res.data === null, `→ ${res.bizmsg}`);

  // 空问卷提交
  res = await api('POST', '/tongue/wenjuan/submit', {
    gender: '男', age: 28, wenjuanTemplates: [], userId: 2
  }, newUserToken);
  check('空问卷处理', res.bizcode !== 10000, `→ ${res.bizmsg}`);

  await pool.end();

  // ========== 汇总 ==========
  console.log('\n========================================');
  console.log('  测试结果汇总');
  console.log('========================================');
  results.forEach(r => console.log(r));
  console.log(`\n  通过: ${pass}  失败: ${fail}  总计: ${pass + fail}`);
  console.log(`  成功率: ${(pass / (pass + fail) * 100).toFixed(1)}%`);
  console.log('========================================\n');
}

main().catch(e => { console.error('测试异常:', e); process.exit(1); });
