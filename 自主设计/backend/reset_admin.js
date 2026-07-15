// 重置管理员密码
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function main() {
  const hash = await bcrypt.hash('admin123', 10);
  console.log('New hash:', hash);
  
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '000595',
    database: 'tongue_diagnosis',
    charset: 'utf8mb4'
  });
  
  const [result] = await pool.query('UPDATE users SET password = ? WHERE id = 1', [hash]);
  console.log('Updated rows:', result.affectedRows);
  
  // 验证
  const [rows] = await pool.query('SELECT id, username, phone, password, role FROM users WHERE id = 1');
  console.log('User:', rows[0].username, rows[0].phone, rows[0].role);
  console.log('Match:', await bcrypt.compare('admin123', rows[0].password));
  
  await pool.end();
}

main().catch(console.error);
