# 中医智能诊断系统 - 项目说明

## 📋 系统概述

一套完整的中医智能健康状态评价小程序系统，包含：
- **前端小程序**：uni-app (Vue 2) 开发，支持微信小程序和H5
- **后端API**：Node.js + Express + MySQL
- **管理后台**：Vue 2 单页Web应用（浏览器直接打开即可使用）

## 🚀 快速启动

### 方式一：一键启动
1. 双击 `启动系统.ps1`（右键 → 用 PowerShell 运行）
2. 等待自动初始化完成
3. 后端服务会在 `http://localhost:8990` 启动

### 方式二：手动启动
1. 确保 MySQL 服务运行中
2. 执行数据库初始化：`backend/database_full.sql`
3. 进入 `backend` 目录，运行 `node app.js`

### 启动管理后台
- 用浏览器直接打开 `admin-web/index.html`

### 启动小程序前端
1. 打开微信开发者工具
2. 导入项目，选择 `自主设计` 根目录
3. 确保 `util/request/request.js` 中 `requestUrl` 指向 `http://localhost:8990`

## 🔐 账号信息

| 角色 | 手机号 | 密码 |
|------|--------|------|
| 管理员 | 13800000000 | admin123 |
| 普通用户 | 通过小程序注册 | 自定义 |

## 📂 目录结构

```
自主设计/
├── app.js / App.vue / main.js / pages.json    # uni-app 配置
├── pages/                                       # 小程序页面
│   ├── index/          # 舌诊首页（图像采集）
│   ├── login/          # 登录注册
│   ├── mine/           # 个人中心
│   ├── result/         # 诊断结果详情
│   ├── test/           # 体质问卷
│   ├── test-result/    # 问卷结果
│   └── forget-password/# 忘记密码
├── components/          # 公共组件
├── static/             # 静态资源
├── util/request/       # 请求工具
│
├── backend/            # 后端API服务
│   ├── app.js          # 入口
│   ├── db.js           # 数据库连接
│   ├── jwt.js          # JWT认证
│   ├── routes/         # 路由配置
│   ├── controllers/    # 控制器
│   │   ├── userController.js       # 用户管理
│   │   ├── diagnosisController.js  # 舌诊管理
│   │   ├── wenjuanController.js    # 问卷管理
│   │   └── adminController.js      # 管理员功能
│   ├── voice_controller.js         # 声音诊断
│   ├── database_full.sql           # 完整数据库脚本
│   └── .env            # 环境变量
│
├── admin-web/          # 管理后台Web界面
│   ├── index.html      # 入口页面
│   ├── style.css       # 样式
│   └── app.js          # 逻辑
│
└── 启动系统.ps1        # 一键启动脚本
```

## 📊 数据库表结构

| 表名 | 说明 |
|------|------|
| users | 用户表（含角色：user/admin） |
| diagnosis_records | 诊断记录（患者档案核心） |
| diagnosis_results | 诊断结果详情 |
| tongue_features | 舌部特征字典 |
| diagnosis_features | 诊断-特征关联 |
| wenjuan_templates | 问卷模板 |
| wenjuan_submissions | 问卷提交记录 |
| voice_records | 声音诊断记录 |
| voice_results | 声音分析结果 |
| admin_logs | 管理员操作日志 |

## 🔌 API 接口列表

### 用户认证
- `POST /tongue/user/login` - 登录
- `POST /tongue/user/register` - 注册
- `GET/POST /tongue/user/userInfo` - 获取用户信息
- `POST /tongue/user/changePassword` - 修改密码
- `POST /tongue/user/updateProfile` - 更新资料

### 舌诊
- `POST /tongue/ai/startDetection` - 开始AI舌诊
- `GET/POST /tongue/ai/detectionInfo` - 获取诊断详情
- `GET /tongue/diagnosis/history` - 诊断历史

### 问卷
- `GET/POST /wenjuan/template/list` - 问卷模板
- `POST /tongue/wenjuan/submit` - 提交问卷
- `GET/POST /tongue/wenjuan/result` - 问卷结果

### 声音诊断
- `POST /tongue/voice/analyze` - 分析
- `POST /tongue/voice/upload` - 上传音频
- `POST /tongue/voice/save` - 保存结果
- `GET /tongue/voice/history` - 历史

### 管理员（需admin角色）
- `GET /admin/users` - 用户列表
- `GET /admin/users/:id` - 用户详情
- `POST /admin/users/updateStatus` - 启用/禁用用户
- `DELETE /admin/users/:id` - 删除用户
- `GET /admin/diagnosis` - 所有诊疗记录
- `GET /admin/wenjuan` - 所有问卷记录
- `GET /admin/statistics` - 数据分析统计
- `POST /admin/diagnosis/notes` - 添加医生备注
- `GET /admin/logs` - 操作日志

## 🎯 功能清单

### 小程序端
- ✅ 用户注册/登录（手机号+密码）
- ✅ 舌诊图像采集（舌面/面部/舌下络脉三张图）
- ✅ AI智能舌诊分析（体质评分+特征分析+健康建议）
- ✅ 体质问卷测试（33题，基于中医体质分类标准）
- ✅ 诊断结果展示（评分+体质+特征+建议+照片）
- ✅ 个人中心（历史记录查看、密码修改）

### 管理后台
- ✅ 管理员登录
- ✅ 数据看板（用户数/诊断数/问卷数统计）
- ✅ 体质分布图表
- ✅ 近7天诊断趋势图
- ✅ 性别/年龄段分布
- ✅ 患者档案管理（搜索/启用/禁用/删除）
- ✅ 诊疗数据留存（全部诊断记录查看/详情/备注）
- ✅ 问卷记录管理
- ✅ 操作日志审计
