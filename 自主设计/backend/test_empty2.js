// 直接测试 wenjuanController
const http = require('http');

const loginData = JSON.stringify({ phone: '13900001111', password: '654321' });

const loginOptions = {
  hostname: 'localhost', port: 8990, path: '/tongue/user/login',
  method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginData) }
};

const loginReq = http.request(loginOptions, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const token = JSON.parse(body).data.token;
    console.log('Token obtained');
    
    // 测试三种空问卷情况
    const tests = [
      { name: '空数组', body: { gender: '男', age: 28, wenjuanTemplates: [], userId: 2 } },
      { name: 'null', body: { gender: '男', age: 28, wenjuanTemplates: null, userId: 2 } },
      { name: 'undefined(不传)', body: { gender: '男', age: 28, userId: 2 } },
      { name: '非数组', body: { gender: '男', age: 28, wenjuanTemplates: 'string', userId: 2 } }
    ];
    
    let i = 0;
    function next() {
      if (i >= tests.length) { process.exit(0); return; }
      const t = tests[i++];
      const data = JSON.stringify(t.body);
      const opts = {
        hostname: 'localhost', port: 8990, path: '/tongue/wenjuan/submit',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'Content-Length': Buffer.byteLength(data) }
      };
      const req = http.request(opts, (res) => {
        let b = '';
        res.on('data', d => b += d);
        res.on('end', () => {
          const r = JSON.parse(b);
          console.log(`[${t.name}] bizcode=${r.bizcode} msg=${r.bizmsg}`);
          next();
        });
      });
      req.write(data);
      req.end();
    }
    next();
  });
});
loginReq.write(loginData);
loginReq.end();
