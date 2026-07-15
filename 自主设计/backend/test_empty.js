(async () => {
  const loginRes = await fetch('http://localhost:8990/tongue/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13900001111', password: '654321' })
  });
  const loginData = await loginRes.json();
  console.log('Login:', loginData.bizmsg);
  
  const submitRes = await fetch('http://localhost:8990/tongue/wenjuan/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + loginData.data.token },
    body: JSON.stringify({ gender: '男', age: 28, wenjuanTemplates: [], userId: 2 })
  });
  const submitData = await submitRes.json();
  console.log('Submit:', submitData.bizcode, submitData.bizmsg);
})();
