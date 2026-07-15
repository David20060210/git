// 中医智能诊断系统 - Web 版
const API = (() => {
  const BASE = ''; // 同源
  let token = localStorage.getItem('token') || '';
  let user = JSON.parse(localStorage.getItem('user') || 'null');

  async function request(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    try {
      const res = await fetch(BASE + path, { ...opts, headers });
      if (!res.ok) {
        console.error('HTTP error:', res.status, res.statusText, 'for', path);
        return { bizcode: res.status, bizmsg: 'HTTP错误: ' + res.status };
      }
      const data = await res.json();
      return data;
    } catch (e) {
      console.error('Request error for', path, ':', e.message);
      return { bizcode: 500, bizmsg: '网络请求失败: ' + e.message };
    }
  }

  return {
    setToken(t, u) { token = t; user = u; localStorage.setItem('token', t); localStorage.setItem('user', JSON.stringify(u)); },
    getToken() { return token; },
    getUser() { return user; },
    clear() { token = ''; user = null; localStorage.removeItem('token'); localStorage.removeItem('user'); },

    register: (phone, password, name) => request('/tongue/user/register', { method: 'POST', body: JSON.stringify({ username: name, phone, password, confirmPassword: password }) }),
    login: (phone, password) => request('/tongue/user/login', { method: 'POST', body: JSON.stringify({ phone, password }) }),
    userInfo: () => request('/tongue/user/info'),
    getFeatures: (m) => request('/module/' + m + '/features'),
    analyze: (m, body) => request('/module/' + m + '/analyze', { method: 'POST', body: JSON.stringify(body) }),
    history: (page = 1, limit = 20, module = '') => request('/module/history?page=' + page + '&limit=' + limit + (module ? '&module=' + module : '')),
    result: (id) => request('/module/result?id=' + id),
  };
})();

// === 路由 ===
function go(hash) { location.hash = hash; }
window.addEventListener('hashchange', render);

function toast(msg, duration = 2000) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), duration);
}

function loading(show, text = '加载中...') {
  let mask = document.querySelector('.loading-mask');
  if (!show) { if (mask) mask.remove(); return; }
  if (!mask) {
    mask = document.createElement('div');
    mask.className = 'loading-mask';
    mask.innerHTML = '<div class="text">' + text + '</div>';
    document.body.appendChild(mask);
  } else {
    mask.querySelector('.text').textContent = text;
  }
}

// === 模块配置 ===
const MODULES = [
  { key: 'eye', name: '眼诊', icon: '👁️', desc: '通过眼部图像分析健康状况', color: '#3d6a8a', tag: 'eye', needImage: true, tip: '请在光线充足处拍摄，眼睛自然睁开' },
  { key: 'face', name: '面诊', icon: '😊', desc: '面部气色与特征分析', color: '#8c5a75', tag: 'face', needImage: true, tip: '正面拍摄，表情自然，光线均匀' },
  { key: 'hand', name: '手诊', icon: '✋', desc: '手掌纹路与气色分析', color: '#8a6a45', tag: 'hand', needImage: true, tip: '掌心朝上，五指自然张开' },
  { key: 'tongue', name: '舌诊', icon: '👅', desc: '舌质舌苔颜色形态分析', color: '#a84a3b', tag: 'tongue', needImage: true, tip: '自然伸舌，避免食物染色' },
  { key: 'voice', name: '语音诊', icon: '🎤', desc: '声音特征分析', color: '#6b5b8a', tag: 'voice', needImage: false, tip: '在安静环境录音，自然说话' },
  { key: 'inquiry', name: '问诊', icon: '📝', desc: '症状描述文本分析', color: '#4a7a5a', tag: 'inquiry', needImage: false, noUpload: true, tip: '详细描述您的症状和感受' },
];

// === 渲染 ===
function render() {
  const app = document.getElementById('app');
  const hash = location.hash.slice(1) || '/';
  const isLoggedIn = !!API.getToken();

  // 角色选择页（入口）
  if (hash === '/' || hash === '') return renderRoleSelect();

  // 需要登录的页面
  if (!isLoggedIn && !hash.startsWith('/login') && !hash.startsWith('/register')) {
    return renderLogin();
  }

  const parts = hash.split('/');
  if (hash === '/login' || hash === '/register') return renderLogin(hash === '/register');
  if (hash === '/home') return renderHome();
  if (parts[1] === 'diagnose' && parts[2]) return renderDiagnose(parts[2]);
  if (parts[1] === 'result' && parts[2]) return renderResult(parts[2]);
  if (hash === '/history') return renderHistory();
  return renderRoleSelect();
}

// === 角色选择页 ===
function renderRoleSelect() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="role-page">
      <div class="role-bg-deco">
        <div class="bg-circle c1"></div>
        <div class="bg-circle c2"></div>
        <div class="bg-circle c3"></div>
      </div>
      <div class="role-container">
        <div class="role-logo">
          <div class="logo-icon">🏥</div>
          <h1>中医智能诊断系统</h1>
          <p>多维度智能健康评估平台</p>
        </div>
        <div class="role-subtitle">请选择您的身份</div>
        <div class="role-cards">
          <div class="role-card user-card" id="role-user">
            <div class="role-icon">👤</div>
            <h2>用户端</h2>
            <p>进行中医智能诊断\n查看个人健康记录\n获取调理建议</p>
            <div class="role-enter">进入诊断 <span>→</span></div>
          </div>
          <div class="role-card admin-card" id="role-admin">
            <div class="role-icon">🛡️</div>
            <h2>管理员端</h2>
            <p>管理用户档案\n查看诊疗数据统计\n系统运营管理</p>
            <div class="role-enter">进入后台 <span>→</span></div>
          </div>
        </div>
        <div class="role-footer">© 2026 中医智能诊断系统 · 辽宁中医药大学</div>
      </div>
    </div>
  `;
  document.getElementById('role-user').onclick = () => {
    if (API.getToken()) { go('/home'); render(); }
    else { go('/login'); render(); }
  };
  document.getElementById('role-admin').onclick = () => {
    // 管理员跳转到独立的 admin-web 页面
    location.href = '/admin-web/';
  };
}

function renderLogin(isRegister = false) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="logo">
          <div class="icon">🏥</div>
          <h1>中医智能诊断系统</h1>
          <p>多维度智能健康评估</p>
        </div>
        <div class="field">
          <label>手机号</label>
          <input id="phone" type="tel" placeholder="请输入手机号" value="${isRegister ? '' : '13800000000'}">
        </div>
        <div class="field">
          <label>密码</label>
          <input id="password" type="password" placeholder="请输入密码" value="${isRegister ? '' : 'admin123'}">
        </div>
        ${isRegister ? `<div class="field"><label>姓名</label><input id="name" type="text" placeholder="请输入姓名"></div>` : ''}
        <div class="actions">
          <button class="btn" id="auth-btn">${isRegister ? '注册' : '登录'}</button>
        </div>
        <div class="switch-mode">
          ${isRegister ? '已有账号？<a onclick="go(\'/login\')">去登录</a>' : '没有账号？<a onclick="go(\'/register\')">去注册</a>'}
        </div>
        ${!isRegister ? '<div class="hint">默认管理员：13800000000 / admin123</div>' : ''}
      </div>
    </div>
  `;
  document.getElementById('auth-btn').onclick = async () => {
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;
    if (!phone || !password) return toast('请填写手机号和密码');
    loading(true);
    try {
      const res = isRegister
        ? await API.register(phone, password, document.getElementById('name').value || '用户')
        : await API.login(phone, password);
      if (res.bizcode === 10000) {
        API.setToken(res.data.token, res.data.user || { phone });
        toast(isRegister ? '注册成功' : '登录成功');
        go('/home');
        render();
      } else {
        toast(res.bizmsg || '操作失败');
      }
    } catch (e) { toast('网络错误: ' + e.message); }
    loading(false);
  };
}

function renderHome() {
  const user = API.getUser() || {};
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-frame">
      <div class="app-header">
        <div class="brand"><span class="icon">🏥</span><span>中医智能诊断</span></div>
        <div class="user-info">
          <div class="avatar">👤</div>
          <span>${user.name || user.phone || '用户'}</span>
          <span class="logout" onclick="doLogout()">退出</span>
        </div>
      </div>
      <div class="app-body">
        <div class="welcome-banner">
          <h2>欢迎，${user.name || user.phone || '用户'} 👋</h2>
          <p>选择下方诊断模块，开始您的中医健康评估</p>
        </div>

        <div class="section-title">📋 诊断模块</div>
        <div class="module-grid">
          ${MODULES.map(m => `
            <div class="module-card" onclick="go('/diagnose/${m.key}')">
              <div class="icon-wrap" style="background:${m.color}20;color:${m.color}">${m.icon}</div>
              <h3>${m.name}</h3>
              <p>${m.desc}</p>
              <span class="module-arrow">→</span>
            </div>
          `).join('')}
        </div>

  `;
}
async function renderDiagnose(moduleKey) {
  const m = MODULES.find(x => x.key === moduleKey);
  console.log('Token exists:', !!API.getToken());
  console.log('Token value:', API.getToken() ? API.getToken().substring(0, 20) + '...' : 'none');
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-frame">
      <div class="app-header">
        <div class="brand"><span class="icon">🏥</span><span>中医智能诊断</span></div>
        <div class="user-info"><div class="avatar">👤</div><span>${(API.getUser() || {}).name || '用户'}</span></div>
      </div>
      <div class="app-body diag-page">
        <div class="diag-header">
          <div class="back" onclick="go('/home')">←</div>
          <h2>${m.icon} ${m.name}</h2>
          <span class="desc">${m.desc}</span>
        </div>

        <!-- 模块主题色条 -->
        <div class="module-banner" style="background:linear-gradient(135deg, ${m.color}, ${m.color}dd)">
          <div class="module-emoji">${m.icon}</div>
          <div class="module-info">
            <h3>${m.name}智能分析</h3>
            <p>${m.tip}</p>
          </div>
        </div>

        <!-- 步骤指示器 -->
        <div class="steps-bar">
          <div class="step-item active" id="step-1">
            <div class="step-num">1</div>
            <div class="step-label">${m.noUpload ? '描述' : '采集'}</div>
          </div>
          <div class="step-item" id="step-2">
            <div class="step-num">2</div>
            <div class="step-label">信息</div>
          </div>
          <div class="step-item" id="step-3">
            <div class="step-num">3</div>
            <div class="step-label">分析</div>
          </div>
        </div>

        <!-- 采集区域：图像/录音/文本 -->
        ${m.noUpload ? `
        <div class="card">
          <div class="section-title" style="margin:0 0 12px">📝 症状描述</div>
          <textarea id="symptom-desc" placeholder="请详细描述您的症状、不适部位、持续时间、加重或缓解因素等..." rows="6" maxlength="2000" style="width:100%;padding:12px;border:1px solid #ddd;border-radius:8px;font-size:14px;resize:vertical;"></textarea>
          <div id="char-count" style="text-align:right;font-size:12px;color:#999;margin-top:4px;">0 / 2000</div>
          
          <!-- 关键词快捷输入 -->
          <div class="keyword-section" style="margin-top:12px;">
            <div style="font-size:12px;color:#666;margin-bottom:8px;">💡 点击关键词快速添加：</div>
            <div class="keyword-tags" id="keyword-tags" style="display:flex;flex-wrap:wrap;gap:8px;">
              ${['头痛', '发热', '咳嗽', '失眠', '乏力', '食欲不振', '胸闷', '腹痛', '腹泻', '便秘', '口干', '口苦', '头晕', '心悸', '腰酸', '关节痛', '畏寒', '盗汗', '多梦', '易怒'].map(k => `
                <span class="keyword-tag" data-keyword="${k}" style="padding:4px 10px;background:#f0f7f4;border:1px solid #c9e0d8;border-radius:12px;font-size:12px;color:#2d7a62;cursor:pointer;transition:all 0.2s;">${k}</span>
              `).join('')}
            </div>
          </div>
        </div>
        ` : `
        <div class="card">
          <div class="section-title" style="margin:0 0 12px">${m.needImage ? '📷 图像采集' : '🎤 录音采集'}</div>
          ${m.needImage ? `
            <div class="upload-area" id="upload-area">
              <div class="scan-line"></div>
              <div class="upload-placeholder">
                <div class="icon">📷</div>
                <div class="text">点击选择${m.name}图片</div>
                <div class="hint">支持 JPG / PNG，光线充足效果更佳</div>
              </div>
            </div>
            <input type="file" id="file-input" accept="image/*" style="display:none">
          ` : `
            <div class="upload-area" id="upload-area">
              <div class="scan-line"></div>
              <div class="upload-placeholder">
                <div class="icon">🎤</div>
                <div class="text">${m.key === 'voice' ? '点击录音（模拟）' : '点击上传录音'}</div>
                <div class="hint">安静环境下录音，效果更准确</div>
              </div>
            </div>
            <input type="file" id="file-input" accept="audio/*" style="display:none">
          `}
        </div>
        `}

        <div class="card">
          <div class="section-title" style="margin:0 0 12px">👤 基本信息</div>
          <div class="gender-group">
            <button class="gender-btn" id="g-male"><span class="gender-icon">♂</span>男</button>
            <button class="gender-btn" id="g-female"><span class="gender-icon">♀</span>女</button>
          </div>
          <div class="age-row">
            <label>年龄</label>
            <input type="number" id="age" placeholder="请输入年龄" min="1" max="120" style="flex:1">
          </div>
        </div>

        <div class="card">
          <div class="section-title" style="margin:0 0 12px">📝 附加描述（可选）</div>
          <textarea id="description" placeholder="请输入您的其他症状或描述（将辅助AI分析）..." rows="3" maxlength="500"></textarea>
        </div>

        <button class="btn submit-btn" id="submit-btn">🚀 开始智能分析</button>
        <div id="result-area"></div>
      </div>
    </div>
  `;

  // 性别选择
  let gender = '';
  document.getElementById('g-male').onclick = () => {
    gender = '男';
    document.getElementById('g-male').classList.add('active');
    document.getElementById('g-female').classList.remove('active');
    updateStep();
  };
  document.getElementById('g-female').onclick = () => {
    gender = '女';
    document.getElementById('g-female').classList.add('active');
    document.getElementById('g-male').classList.remove('active');
    updateStep();
  };

  // 步骤更新函数
  function updateStep() {
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const step3 = document.getElementById('step-3');
    [step1, step2, step3].forEach(s => s.classList.remove('active', 'done'));
    const hasInput = m.noUpload ? document.getElementById('symptom-desc').value.trim().length > 0 : fileData;
    if (hasInput) { step1.classList.add('done'); step2.classList.add('active'); }
    else { step1.classList.add('active'); return; }
    if (gender) { step2.classList.remove('active'); step2.classList.add('done'); step3.classList.add('active'); }
  }

  // 文件上传
  let fileData = null;
  if (!m.noUpload) {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    uploadArea.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        fileData = ev.target.result;
        uploadArea.classList.add('has-image');
        if (m.needImage) {
          uploadArea.innerHTML = `<img src="${fileData}" alt="preview">`;
        } else {
          uploadArea.innerHTML = `<div class="upload-placeholder"><div class="icon">✅</div><div class="text">${file.name}</div><div class="hint">点击重新选择</div></div>`;
        }
        updateStep();
      };
      reader.readAsDataURL(file);
    };
  } else {
    // 问诊模块：文本输入字数统计 + 关键词点击
    const symptomDesc = document.getElementById('symptom-desc');
    const charCount = document.getElementById('char-count');
    if (symptomDesc && charCount) {
      symptomDesc.addEventListener('input', () => {
        const len = symptomDesc.value.length;
        charCount.textContent = len + ' / 2000';
        updateStep();
      });
    }
    // 关键词点击事件
    document.querySelectorAll('.keyword-tag').forEach(tag => {
      tag.addEventListener('click', () => {
        const keyword = tag.getAttribute('data-keyword');
        if (symptomDesc) {
          const current = symptomDesc.value;
          const separator = current.length > 0 && !current.endsWith('，') && !current.endsWith('。') ? '，' : '';
          symptomDesc.value = current + separator + keyword;
          const len = symptomDesc.value.length;
          charCount.textContent = len + ' / 2000';
          updateStep();
          // 视觉反馈
          tag.style.background = '#2d7a62';
          tag.style.color = '#fff';
          setTimeout(() => {
            tag.style.background = '#f0f7f4';
            tag.style.color = '#2d7a62';
          }, 300);
        }
      });
    });
  }

  // 加载特征 - 已移除，改为AI自动检测
  // 特征选择步骤已移除，系统通过深度学习模型自动分析图像/音频特征
  // 不再需要用户手动选择症状特征

  // 提交
  document.getElementById('submit-btn').onclick = async () => {
    if (!gender) return toast('请选择性别');
    const age = parseInt(document.getElementById('age').value);
    if (!age || age < 1) return toast('请输入有效年龄');
    const description = document.getElementById('description').value.trim();

    const body = { gender, age, description };
    if (m.noUpload) {
      const symptomDesc = document.getElementById('symptom-desc').value.trim();
      if (!symptomDesc) return toast('请填写症状描述');
      body.symptomDesc = symptomDesc;
    } else {
      if (m.needImage && fileData) body.imageData = fileData;
      if (!m.needImage && fileData) body.audioData = fileData;
    }

    loading(true, 'AI正在智能分析中...');
    try {
      const res = await API.analyze(moduleKey, body);
      if (res.bizcode === 10000) {
        showResult(res.data);
        toast('分析完成');
        // 更新步骤状态为全部完成
        document.getElementById('step-3').classList.remove('active');
        document.getElementById('step-3').classList.add('done');
      } else {
        toast(res.bizmsg || '分析失败');
      }
    } catch (e) {
      console.error('Analyze error:', e);
      toast('网络错误: ' + (e.message || '请检查网络连接'));
    }
    loading(false);
  };
}

function showResult(data) {
  const area = document.getElementById('result-area');
  const score = data.score || 0;
  const scoreColor = score >= 80 ? '#c9a66b' : score >= 60 ? '#ff9800' : '#f56c6c';
  area.innerHTML = `
    <div class="result-area">
      <div class="section-title">📊 分析结果</div>
      <div class="score-card">
        <div class="left">
          <div class="score-num" style="color: white">${score}</div>
          <div class="score-label">健康评分</div>
        </div>
        <div class="right">
          <div class="physique">${data.physique || '-'}</div>
          <div class="condition">${data.condition || ''}</div>
        </div>
      </div>
      ${data.risk_warning ? `<div class="result-card"><div class="card-title">⚠️ 风险提示</div><div class="card-content">${data.risk_warning}</div></div>` : ''}
      ${data.advice && data.advice.length ? `<div class="result-card"><div class="card-title">💡 调理建议</div>${data.advice.map(a => `<div class="advice-item"><span class="dot">•</span><span>${a}</span></div>`).join('')}</div>` : ''}
      ${data.acupressure && data.acupressure.length ? `<div class="result-card"><div class="card-title">🎯 穴位按摩</div><div class="acupressure-list">${Array.isArray(data.acupressure) ? data.acupressure.map(a => `<span class="acupressure-tag">${a}</span>`).join('') : `<span class="acupressure-tag">${data.acupressure}</span>`}</div></div>` : ''}
      <button class="btn btn-outline" style="width:100%;margin-top:16px" onclick="go('/result/${data.id}')">查看详情</button>
      <button class="btn" style="width:100%;margin-top:10px" onclick="go('/home')">返回首页</button>
    </div>
  `;
  area.scrollIntoView({ behavior: 'smooth' });
}

async function renderResult(id) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-frame">
      <div class="app-header">
        <div class="brand"><span class="icon">🏥</span><span>中医智能诊断</span></div>
        <div class="user-info"><div class="avatar">👤</div><span>${(API.getUser() || {}).name || '用户'}</span></div>
      </div>
      <div class="app-body">
        <div class="diag-header">
          <div class="back" onclick="go('/history')">←</div>
          <h2>诊断详情</h2>
        </div>
        <div id="detail-area"><div class="empty"><div class="icon">⏳</div><div class="text">加载中...</div></div></div>
      </div>
    </div>
  `;
  try {
    const res = await API.result(id);
    const area = document.getElementById('detail-area');
    if (res.bizcode === 10000) {
      const r = res.data;
      const m = MODULES.find(x => x.key === r.record_type) || MODULES[0];
      area.innerHTML = `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span class="module-tag tag-${m.tag}" style="background:${m.color}20;color:${m.color};padding:4px 12px;border-radius:6px;font-size:13px">${m.name}</span>
            <span style="font-size:13px;color:var(--text-3)">${new Date(r.created_at).toLocaleString()}</span>
          </div>
          <div style="display:flex;gap:16px;margin-bottom:12px;font-size:14px;color:var(--text-2)">
            <span>性别：${r.gender}</span>
            <span>年龄：${r.age}</span>
          </div>
          ${r.description ? `<div style="padding:10px;background:#f5f7fa;border-radius:8px;font-size:13px;color:var(--text-2);margin-bottom:12px">${r.description}</div>` : ''}
        </div>
        <div class="score-card">
          <div class="left">
            <div class="score-num">${r.score || '-'}</div>
            <div class="score-label">健康评分</div>
          </div>
          <div class="right">
            <div class="physique">${r.physique_name || '-'}</div>
            <div class="condition">${r.condition || ''}</div>
          </div>
        </div>
        ${r.risk_warning ? `<div class="result-card"><div class="card-title">⚠️ 风险提示</div><div class="card-content">${r.risk_warning}</div></div>` : ''}
        ${r.advice && r.advice.length ? `<div class="result-card"><div class="card-title">💡 调理建议</div>${r.advice.map(a => `<div class="advice-item"><span class="dot">•</span><span>${a}</span></div>`).join('')}</div>` : ''}
        ${r.acupressure && r.acupressure.length ? `<div class="result-card"><div class="card-title">🎯 穴位按摩</div><div class="acupressure-list">${r.acupressure.map(a => `<span class="acupressure-tag">${a}</span>`).join('')}</div></div>` : ''}
        ${r.features && r.features.length ? `<div class="result-card"><div class="card-title">🔍 检测特征</div><div class="acupressure-list">${r.features.map(f => `<span class="acupressure-tag">${f.name || f}</span>`).join('')}</div></div>` : ''}
        <button class="btn" style="width:100%;margin-top:16px" onclick="go('/home')">返回首页</button>
      `;
    } else {
      area.innerHTML = `<div class="empty"><div class="icon">❌</div><div class="text">${res.bizmsg || '加载失败'}</div></div>`;
    }
  } catch (e) {
    document.getElementById('detail-area').innerHTML = `<div class="empty"><div class="icon">❌</div><div class="text">网络错误</div></div>`;
  }
}

async function renderHistory() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-frame">
      <div class="app-header">
        <div class="brand"><span class="icon">🏥</span><span>中医智能诊断</span></div>
        <div class="user-info"><div class="avatar">👤</div><span>${(API.getUser() || {}).name || '用户'}</span></div>
      </div>
      <div class="app-body">
        <div class="diag-header">
          <div class="back" onclick="go('/home')">←</div>
          <h2>📜 历史记录</h2>
        </div>
        <div id="history-area"><div class="empty"><div class="icon">⏳</div><div class="text">加载中...</div></div></div>
      </div>
    </div>
  `;
  try {
    const res = await API.history(1, 50);
    const area = document.getElementById('history-area');
    if (res.bizcode === 10000 && res.data.list.length > 0) {
      area.innerHTML = '<div class="history-list">' + res.data.list.map(r => {
        const m = MODULES.find(x => x.key === r.record_type) || MODULES[0];
        return `<div class="history-item" onclick="go('/result/${r.id}')">
          <div class="top">
            <span class="module-tag tag-${m.tag}" style="background:${m.color}20;color:${m.color}">${m.name}</span>
            <span class="time">${new Date(r.created_at).toLocaleString()}</span>
          </div>
          <div class="info">
            <span class="physique">${r.physique_name || '-'} · ${r.gender}/${r.age}</span>
            <span class="score">${r.score || '-'}</span>
          </div>
        </div>`;
      }).join('') + '</div>';
    } else {
      area.innerHTML = '<div class="empty"><div class="icon">📋</div><div class="text">暂无记录</div></div>';
    }
  } catch (e) {
    document.getElementById('history-area').innerHTML = '<div class="empty"><div class="icon">❌</div><div class="text">加载失败</div></div>';
  }
}

function doLogout() {
  API.clear();
  go('/');
  render();
}

// 启动
render();





