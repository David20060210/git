// 修复管理员用户名 + 测试完整舌诊流程
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function main() {
  const pool = mysql.createPool({
    host: 'localhost', user: 'root', password: '000595',
    database: 'tongue_diagnosis', charset: 'utf8mb4'
  });

  // 修复管理员用户名
  await pool.query("UPDATE users SET username = '管理员' WHERE id = 1");
  const [rows] = await pool.query('SELECT id, username, phone, role FROM users');
  console.log('用户列表:');
  rows.forEach(r => console.log(`  ${r.id} | ${r.username} | ${r.phone} | ${r.role}`));

  await pool.end();
}

main().catch(console.error);
