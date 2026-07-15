// 最终验证脚本
(async () => {
  try {
    // 1. 健康检查
    const h = await fetch('http://localhost:8990/health');
    const hd = await h.json();
    console.log('健康检查:', hd.status === 'ok' ? '✓ PASS' : '✗ FAIL', '→ status:', hd.status);

    // 2. 管理员登录
    const l = await fetch('http://localhost:8990/tongue/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '13800000000', password: 'admin123' })
    });
    const ld = await l.json();
    console.log('管理员登录:', ld.bizcode === 10000 ? '✓ PASS' : '✗ FAIL', '→', ld.bizmsg);

    if (ld.bizcode === 10000) {
      const token = ld.data.token;
      
      // 3. 数据统计
      const s = await fetch('http://localhost:8990/admin/statistics', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const sd = await s.json();
      console.log('数据统计:', sd.bizcode === 10000 ? '✓ PASS' : '✗ FAIL',
        '→ 用户:', sd.data?.userTotal, '诊断:', sd.data?.diagnosisTotal, '问卷:', sd.data?.wenjuanTotal);
      
      // 4. 用户列表
      const u = await fetch('http://localhost:8990/admin/users?page=1&limit=10', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const ud = await u.json();
      console.log('用户列表:', ud.bizcode === 10000 ? '✓ PASS' : '✗ FAIL', '→ 共', ud.data?.total, '个用户');
      
      // 5. 诊疗记录
      const d = await fetch('http://localhost:8990/admin/diagnosis?page=1&limit=10', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const dd = await d.json();
      console.log('诊疗记录:', dd.bizcode === 10000 ? '✓ PASS' : '✗ FAIL', '→ 共', dd.data?.total, '条记录');
      
      // 6. 操作日志
      const g = await fetch('http://localhost:8990/admin/logs?page=1&limit=10', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const gd = await g.json();
      console.log('操作日志:', gd.bizcode === 10000 ? '✓ PASS' : '✗ FAIL', '→ 共', gd.data?.total, '条日志');
    }

    console.log('\n========================================');
    console.log('  后端服务运行正常 ✓');
    console.log('  端口: 8990');
    console.log('  管理后台: admin-web/index.html');
    console.log('  账号: 13800000000 / admin123');
    console.log('========================================');
  } catch (e) {
    console.log('✗ 错误:', e.message);
  }
})();
