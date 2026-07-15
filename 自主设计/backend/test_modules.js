// 测试五大诊断模块接口
(async () => {
  try {
    // 1. 管理员登录获取 token
    const l = await fetch('http://localhost:8990/tongue/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '13800000000', password: 'admin123' })
    });
    const ld = await l.json();
    const token = ld.data.token;
    const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
    console.log('✓ 管理员登录成功');

    // 2. 测试各模块特征获取
    const modules = ['eye', 'face', 'hand', 'voice', 'inquiry'];
    for (const m of modules) {
      const r = await fetch(`http://localhost:8990/module/${m}/features`, { headers });
      const d = await r.json();
      if (d.bizcode === 10000) {
        console.log(`✓ ${m} 模块特征: ${d.data.features.length} 个`);
      } else {
        console.log(`✗ ${m} 模块特征获取失败:`, d.bizmsg);
      }
    }

    // 3. 测试眼诊分析
    const eye = await fetch('http://localhost:8990/module/eye/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        gender: '男', age: 25, features: [1, 6], imageData: 'test.jpg', description: '黑眼圈明显'
      })
    });
    const ed = await eye.json();
    if (ed.bizcode === 10000) {
      console.log('✓ 眼诊分析成功:', ed.data.physique, ed.data.score + '分');
      console.log('  诊断:', ed.data.condition);
      console.log('  建议:', ed.data.advice.length + '条');
      console.log('  穴位:', ed.data.acupressure.substring(0, 30) + '...');
    } else {
      console.log('✗ 眼诊分析失败:', ed.bizmsg);
    }

    // 4. 测试面诊分析
    const face = await fetch('http://localhost:8990/module/face/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        gender: '女', age: 30, features: [2, 8]
      })
    });
    const fd = await face.json();
    if (fd.bizcode === 10000) {
      console.log('✓ 面诊分析成功:', fd.data.physique, fd.data.score + '分');
    } else {
      console.log('✗ 面诊分析失败:', fd.bizmsg);
    }

    // 5. 测试问诊分析
    const inq = await fetch('http://localhost:8990/module/inquiry/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        gender: '男', age: 40, features: [3, 4, 5]
      })
    });
    const id_ = await inq.json();
    if (id_.bizcode === 10000) {
      console.log('✓ 问诊分析成功:', id_.data.physique, id_.data.score + '分');
    } else {
      console.log('✗ 问诊分析失败:', id_.bizmsg);
    }

    // 6. 测试语音诊断
    const voice = await fetch('http://localhost:8990/module/voice/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        gender: '男', age: 35, features: [1, 8]
      })
    });
    const vd = await voice.json();
    if (vd.bizcode === 10000) {
      console.log('✓ 语音诊断成功:', vd.data.physique, vd.data.score + '分');
    } else {
      console.log('✗ 语音诊断失败:', vd.bizmsg);
    }

    // 7. 测试手诊分析
    const hand = await fetch('http://localhost:8990/module/hand/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        gender: '女', age: 28, features: [1, 7]
      })
    });
    const hd = await hand.json();
    if (hd.bizcode === 10000) {
      console.log('✓ 手诊分析成功:', hd.data.physique, hd.data.score + '分');
    } else {
      console.log('✗ 手诊分析失败:', hd.bizmsg);
    }

    // 8. 测试历史记录
    const h = await fetch('http://localhost:8990/module/history?page=1&limit=10', { headers });
    const hd2 = await h.json();
    if (hd2.bizcode === 10000) {
      console.log('✓ 历史记录:', hd2.data.total + '条');
    }

    // 9. 边界测试：无效模块
    const invalid = await fetch('http://localhost:8990/module/invalid/features', { headers });
    const ind = await invalid.json();
    console.log(ind.bizcode === 400 ? '✓ 无效模块拦截成功' : '✗ 无效模块未拦截');

    // 10. 边界测试：空特征
    const emptyFeatures = await fetch('http://localhost:8990/module/eye/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({ gender: '男', age: 25, features: [] })
    });
    const efd = await emptyFeatures.json();
    console.log(efd.bizcode === 400 ? '✓ 空特征拦截成功' : '✗ 空特征未拦截');

    console.log('\n========================================');
    console.log('  五大诊断模块接口测试完成');
    console.log('========================================');
  } catch (e) {
    console.log('错误:', e.message);
  }
})();
