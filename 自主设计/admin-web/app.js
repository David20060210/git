// 中医智能诊断系统 - 管理后台前端逻辑
new Vue({
  el: '#app',
  data: {
    // 登录
    loggedIn: false,
    loginForm: { phone: '', password: '' },
    currentUserId: 0,
    token: '',
    // 导航
    tab: 'dashboard',
    // 数据
    stats: {},
    users: { list: [], total: 0 },
    usersPage: 1,
    searchKeyword: '',
    diagnosis: { list: [], total: 0 },
    diagPage: 1,
    diagFilter: { userId: '' },
    wenjuan: { list: [], total: 0 },
    wenjuanPage: 1,
    logs: { list: [], total: 0 },
    logsPage: 1,
    // 弹窗
    showDetailModal: false,
    detailData: {},
    showNotesForm: false,
    notesContent: '',
    currentNotesRecordId: null,
    // API
    apiBase: 'http://localhost:8990',
    // 饼图颜色
    pieColors: ['#667eea', '#764ba2', '#52c41a', '#faad14', '#f5222d', '#1890ff', '#13c2c2', '#eb2f96']
  },
  mounted() {
    // 检查本地存储的token
    const savedToken = localStorage.getItem('adminToken');
    if (savedToken) {
      this.token = savedToken;
      this.loggedIn = true;
      this.currentUserId = parseInt(localStorage.getItem('adminUserId') || 0);
      this.loadStatistics();
    }
  },
  methods: {
    // API请求封装
    async apiPost(url, data = {}) {
      const res = await fetch(this.apiBase + url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + this.token
        },
        body: JSON.stringify(data)
      });
      return res.json();
    },
    async apiGet(url) {
      const res = await fetch(this.apiBase + url, {
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + this.token }
      });
      return res.json();
    },
    async apiDelete(url) {
      const res = await fetch(this.apiBase + url, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + this.token }
      });
      return res.json();
    },

    // 登录
    async doLogin() {
      if (!this.loginForm.phone || !this.loginForm.password) {
        alert('请输入手机号和密码');
        return;
      }
      const res = await this.apiPost('/tongue/user/login', this.loginForm);
      if (res.bizcode === 10000) {
        if (res.data.role !== 'admin') {
          alert('非管理员账号，无权登录管理后台');
          return;
        }
        this.token = res.data.token;
        this.currentUserId = res.data.id;
        this.loggedIn = true;
        localStorage.setItem('adminToken', this.token);
        localStorage.setItem('adminUserId', this.currentUserId);
        this.loadStatistics();
      } else {
        alert(res.bizmsg || '登录失败');
      }
    },

    // 退出
    logout() {
      this.loggedIn = false;
      this.token = '';
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUserId');
      this.tab = 'dashboard';
    },

    // 加载统计数据
    async loadStatistics() {
      const res = await this.apiGet('/admin/statistics');
      if (res.bizcode === 10000) {
        this.stats = res.data;
      }
    },

    // 加载用户列表
    async loadUsers() {
      const url = `/admin/users?page=${this.usersPage}&limit=20&keyword=${encodeURIComponent(this.searchKeyword)}`;
      const res = await this.apiGet(url);
      if (res.bizcode === 10000) {
        this.users = res.data;
      }
    },

    // 切换用户状态
    async toggleUserStatus(user) {
      if (!confirm(`确定要${user.status === 1 ? '禁用' : '启用'}用户 ${user.username} 吗？`)) return;
      const res = await this.apiPost('/admin/users/updateStatus', {
        userId: user.id,
        status: user.status === 1 ? 0 : 1
      });
      if (res.bizcode === 10000) {
        alert('操作成功');
        this.loadUsers();
      } else {
        alert(res.bizmsg || '操作失败');
      }
    },

    // 删除用户
    async deleteUser(user) {
      if (!confirm(`确定要删除用户 ${user.username} (${user.phone}) 吗？此操作不可恢复！`)) return;
      const res = await this.apiDelete('/admin/users/' + user.id);
      if (res.bizcode === 10000) {
        alert('删除成功');
        this.loadUsers();
      } else {
        alert(res.bizmsg || '删除失败');
      }
    },

    // 加载诊断记录
    async loadDiagnosis() {
      let url = `/admin/diagnosis?page=${this.diagPage}&limit=20`;
      if (this.diagFilter.userId) url += `&userId=${this.diagFilter.userId}`;
      const res = await this.apiGet(url);
      if (res.bizcode === 10000) {
        this.diagnosis = res.data;
      }
    },

    // 查看诊断详情
    async viewDiagnosisDetail(id) {
      const res = await this.apiGet('/tongue/ai/detectionInfo?recordId=' + id);
      if (res.bizcode === 10000) {
        this.detailData = res.data;
        this.showDetailModal = true;
      } else {
        alert(res.bizmsg || '获取详情失败');
      }
    },

    // 显示备注弹窗
    showNotesModal(recordId) {
      this.currentNotesRecordId = recordId;
      this.notesContent = '';
      this.showNotesForm = true;
    },

    // 提交备注
    async submitNotes() {
      if (!this.notesContent.trim()) {
        alert('请输入备注内容');
        return;
      }
      const res = await this.apiPost('/admin/diagnosis/notes', {
        recordId: this.currentNotesRecordId,
        notes: this.notesContent
      });
      if (res.bizcode === 10000) {
        alert('备注添加成功');
        this.showNotesForm = false;
        this.loadDiagnosis();
      } else {
        alert(res.bizmsg || '操作失败');
      }
    },

    // 加载问卷记录
    async loadWenjuan() {
      const url = `/admin/wenjuan?page=${this.wenjuanPage}&limit=20`;
      const res = await this.apiGet(url);
      if (res.bizcode === 10000) {
        this.wenjuan = res.data;
      }
    },

    // 加载操作日志
    async loadLogs() {
      const url = `/admin/logs?page=${this.logsPage}&limit=20`;
      const res = await this.apiGet(url);
      if (res.bizcode === 10000) {
        this.logs = res.data;
      }
    },

    // 柱状图宽度计算
    barWidth(count, list) {
      if (!list || list.length === 0) return '0%';
      const max = Math.max(...list.map(i => i.count), 1);
      return Math.round((count / max) * 100) + '%';
    },

    // 折线图高度计算
    lineHeight(count, list) {
      if (!list || list.length === 0) return '4px';
      const max = Math.max(...list.map(i => i.count), 1);
      const height = Math.max((count / max) * 160, 4);
      return height + 'px';
    },

    // 饼图样式计算
    pieChartStyle(list) {
      if (!list || list.length === 0) return {};
      const total = list.reduce((sum, item) => sum + item.count, 0);
      let currentPercent = 0;
      const gradients = [];
      list.forEach((item, index) => {
        const percent = (item.count / total) * 100;
        const color = this.pieColors[index % this.pieColors.length];
        gradients.push(`${color} ${currentPercent}% ${currentPercent + percent}%`);
        currentPercent += percent;
      });
      return {
        background: `conic-gradient(${gradients.join(', ')})`
      };
    },

    // 工具方法
    formatDate(d) {
      if (!d) return '';
      return d.substring(5);
    },
    formatDateTime(d) {
      if (!d) return '-';
      return d.replace('T', ' ').substring(0, 19);
    },
    adviceLabel(key) {
      const map = { food: '饮食建议', music: '音乐调理', sleep: '作息建议', sport: '运动方案', treatment: '中医调理' };
      return map[key] || key;
    }
  }
});
