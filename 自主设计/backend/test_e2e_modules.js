// 端到端完整测试：五大诊断模块全流程
(async () => {
  const BASE = 'http://localhost:8990';
  let pass = 0, fail = 0;
  const ok = (msg) => { console.log('  PASS:', msg); pass++; };
  const bad = (msg) => { console.log('  FAIL:', msg); fail++; };

  try {
    // 1. 注册测试用户
    const testPhone = '13900009999';
    let regRes = await fetch(`${BASE}/tongue/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone, password: 'test123', name: '测试用户' })
    });
    let regData = await regRes.json();
    
    // 2. 登录
    let loginRes = await fetch(`${BASE}/tongue/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone, password: 'test123' })
    });
    let loginData = await loginRes.json();
    if (loginData.bizcode !== 10000) {
      // 已存在则直接登录
      loginRes = await fetch(`${BASE}/tongue/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testPhone, password: 'test123' })
      });
      loginData = await loginRes.json();
    }
    const token = loginData.data.token;
    const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
    console.log('\n=== 用户认证 ===');
    loginData.bizcode === 10000 ? ok('用户登录成功') : bad('用户登录失败: ' + loginData.bizmsg);

    // 3. 测试所有 6 个模块
    const modules = [
      { name: 'eye', cn: '眼诊', features: [1, 6], hasImage: true },
      { name: 'face', cn: '面诊', features: [2, 7], hasImage: true },
      { name: 'hand', cn: '手诊', features: [3, 9], hasImage: true },
      { name: 'tongue', cn: '舌诊', features: [1, 3], hasImage: true },
      { name: 'voice', cn: '语音', features: [1, 8], hasImage: false },
      { name: 'inquiry', cn: '问诊', features: [3, 4, 10], hasImage: false }
    ];

    const recordIds = [];

    for (const m of modules) {
      console.log(`\n=== ${m.cn}模块 ===`);
      
      // 获取特征
      const fRes = await fetch(`${BASE}/module/${m.name}/features`, { headers });
      const fData = await fRes.json();
      fData.bizcode === 10000 && fData.data.features.length > 0
        ? ok(`特征列表: ${fData.data.features.length}个`)
        : bad(`特征列表失败: ${fData.bizmsg}`);

      // 提交分析
      const body = {
        gender: '男',
        age: 25,
        features: m.features,
        description: `${m.cn}测试`
      };
      if (m.hasImage) body.imageData = 'test_image_' + m.name + '.jpg';
      else body.audioData = 'test_audio.mp3';

      const aRes = await fetch(`${BASE}/module/${m.name}/analyze`, {
        method: 'POST', headers, body: JSON.stringify(body)
      });
      const aData = await aRes.json();
      if (aData.bizcode === 10000) {
        ok(`分析成功: ${aData.data.physique} ${aData.data.score}分`);
        ok(`诊断: ${aData.data.condition}`);
        ok(`建议: ${aData.data.advice.length}条`);
        ok(`穴位: ${aData.data.acupressure ? '有' : '无'}`);
        recordIds.push(aData.data.id);
      } else {
        bad(`分析失败: ${aData.bizmsg}`);
      }
    }

    // 4. 历史记录
    console.log('\n=== 历史记录 ===');
    const hRes = await fetch(`${BASE}/module/history?page=1&limit=20`, { headers });
    const hData = await hRes.json();
    if (hData.bizcode === 10000) {
      ok(`总记录数: ${hData.data.total}`);
      ok(`返回条数: ${hData.data.list.length}`);
    } else {
      bad('历史记录失败');
    }

    // 按模块筛选历史
    const eRes = await fetch(`${BASE}/module/history?module=eye&page=1&limit=10`, { headers });
    const eData = await eRes.json();
    if (eData.bizcode === 10000 && eData.data.list.every(r => r.record_type === 'eye')) {
      ok('按模块筛选历史: 正确');
    } else {
      bad('按模块筛选历史: 失败');
    }

    // 5. 获取单条结果
    if (recordIds.length > 0) {
      const rRes = await fetch(`${BASE}/module/result?id=${recordIds[0]}`, { headers });
      const rData = await rRes.json();
      rData.bizcode === 10000 ? ok('获取结果详情: 成功') : bad('获取结果详情失败');
    }

    // 6. 边界测试
    console.log('\n=== 边界测试 ===');
    // 无效模块
    const iRes = await fetch(`${BASE}/module/invalid/features`, { headers });
    const iData = await iRes.json();
    iData.bizcode === 400 ? ok('无效模块拦截') : bad('无效模块未拦截');

    // 空特征
    const e2Res = await fetch(`${BASE}/module/eye/analyze`, {
      method: 'POST', headers, body: JSON.stringify({ gender: '男', age: 25, features: [] })
    });
    const e2Data = await e2Res.json();
    e2Data.bizcode === 400 ? ok('空特征拦截') : bad('空特征未拦截');

    // 缺少性别
    const e3Res = await fetch(`${BASE}/module/eye/analyze`, {
      method: 'POST', headers, body: JSON.stringify({ age: 25, features: [1] })
    });
    const e3Data = await e3Res.json();
    e3Data.bizcode === 400 ? ok('缺少性别拦截') : bad('缺少性别未拦截');

    // 未认证
    const e4Res = await fetch(`${BASE}/module/eye/features`);
    const e4Data = await e4Res.json();
    e4Data.bizcode === 401 ? ok('未认证拦截') : bad('未认证未拦截');

    // 总结
    console.log('\n========================================');
    console.log(`  总计: ${pass + fail}  通过: ${pass}  失败: ${fail}`);
    console.log('========================================');
  } catch (e) {
    console.log('错误:', e.message, e.stack);
  }
})();
