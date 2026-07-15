// 完整流程测试
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function apiCall(base, method, path, body, token) {
  const url = base + path;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return res.json();
}

async function main() {
  const base = 'http://localhost:8990';
  console.log('=== 完整流程测试 ===\n');

  // 1. 管理员登录
  console.log('[1] 管理员登录...');
  let res = await apiCall(base, 'POST', '/tongue/user/login', { phone: '13800000000', password: 'admin123' });
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功' : '✗ 失败 - ' + res.bizmsg);
  const adminToken = res.data?.token;

  // 2. 普通用户注册
  console.log('[2] 普通用户注册...');
  res = await apiCall(base, 'POST', '/tongue/user/register', {
    username: '测试患者', phone: '13900001234', password: '123456', confirmPassword: '123456'
  });
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功' : '✗ ' + res.bizmsg);
  const userToken = res.data?.token;

  // 3. 用户登录
  console.log('[3] 普通用户登录...');
  res = await apiCall(base, 'POST', '/tongue/user/login', { phone: '13900001234', password: '123456' });
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功' : '✗ ' + res.bizmsg);
  const token = res.data?.token;

  // 4. 获取问卷模板
  console.log('[4] 获取问卷模板...');
  res = await apiCall(base, 'POST', '/wenjuan/template/list', {}, token);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (' + res.data.length + '题)' : '✗ ' + res.bizmsg);

  // 5. 提交问卷
  console.log('[5] 提交问卷...');
  const answers = res.data.map(t => ({ id: t.id, selectedOption: ['没有','很少','有时','经常','总是'][t.id % 5] }));
  res = await apiCall(base, 'POST', '/tongue/wenjuan/submit', {
    gender: '男', age: 25, wenjuanTemplates: answers, userId: 3
  }, token);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (' + res.data.bodyMain + ')' : '✗ ' + res.bizmsg);

  // 6. 开始舌诊
  console.log('[6] 开始AI舌诊...');
  res = await apiCall(base, 'POST', '/tongue/ai/startDetection', {
    age: 25, gender: '男',
    tfImage: 'https://example.com/tf.jpg',
    ffImage: 'https://example.com/ff.jpg',
    tbImage: 'https://example.com/tb.jpg'
  }, token);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (ID:' + res.data.id + ', 体质:' + res.data.physique_name + ', 评分:' + res.data.score + ')' : '✗ ' + res.bizmsg);
  const recordId = res.data?.id;

  // 7. 获取诊断详情
  console.log('[7] 获取诊断详情...');
  res = await apiCall(base, 'GET', '/tongue/ai/detectionInfo?recordId=' + recordId, null, token);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (体质:' + res.data.physique_name + ', 特征数:' + (res.data.features?.length || 0) + ')' : '✗ ' + res.bizmsg);

  // 8. 获取用户信息
  console.log('[8] 获取用户信息...');
  res = await apiCall(base, 'GET', '/tongue/user/userInfo', null, token);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (recordId:' + res.data.recordId + ', wenjuanId:' + res.data.wenjuanId + ')' : '✗ ' + res.bizmsg);

  // 9. 管理员统计
  console.log('[9] 管理员统计数据...');
  res = await apiCall(base, 'GET', '/admin/statistics', null, adminToken);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功' : '✗ ' + res.bizmsg);
  if (res.data) {
    console.log('  用户数:', res.data.userTotal);
    console.log('  诊断数:', res.data.diagnosisTotal);
    console.log('  问卷数:', res.data.wenjuanTotal);
    console.log('  体质分布:', JSON.stringify(res.data.physiqueDistribution));
  }

  // 10. 管理员查看诊疗记录
  console.log('[10] 管理员查看诊疗记录...');
  res = await apiCall(base, 'GET', '/admin/diagnosis?page=1&limit=5', null, adminToken);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (' + res.data.total + '条记录)' : '✗ ' + res.bizmsg);

  // 11. 管理员添加医生备注
  console.log('[11] 添加医生备注...');
  res = await apiCall(base, 'POST', '/admin/diagnosis/notes', {
    recordId: recordId, notes: '建议进一步检查，注意调理脾胃'
  }, adminToken);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功' : '✗ ' + res.bizmsg);

  // 12. 管理员查看操作日志
  console.log('[12] 查看操作日志...');
  res = await apiCall(base, 'GET', '/admin/logs?page=1&limit=5', null, adminToken);
  console.log('  结果:', res.bizcode === 10000 ? '✓ 成功 (' + res.data.total + '条日志)' : '✗ ' + res.bizmsg);

  console.log('\n=== 测试完成 ===');
}

main().catch(console.error);
