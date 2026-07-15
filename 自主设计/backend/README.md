# 中医舌诊系统后端API

## 项目介绍

这是一个基于Node.js + Express + MySQL开发的中医舌诊系统后端API，提供用户认证和诊断记录管理功能。

## 技术栈

- Node.js
- Express.js
- MySQL
- JSON Web Token (JWT) 认证
- bcrypt 密码加密
- dotenv 环境变量管理

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制并编辑`.env`文件：

```bash
# 数据库连接信息
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=tongue_diagnosis

# JWT密钥
JWT_SECRET=your_jwt_secret_key

# 服务器端口
PORT=8990

# 环境
NODE_ENV=development
```

### 3. 运行服务器

```bash
node app.js
```

服务器将在端口8990上启动。

## API接口文档

### 用户认证

#### 用户登录
- **URL**: `/tongue/user/login`
- **方法**: `POST`
- **请求体**:
  ```json
  {
    "phone": "13800138000",
    "password": "password123"
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "登录成功",
    "data": {
      "token": "jwt_token_here",
      "user": {
        "id": 1,
        "username": "张三",
        "phone": "13800138000"
      }
    }
  }
  ```

#### 用户注册
- **URL**: `/tongue/user/register`
- **方法**: `POST`
- **请求体**:
  ```json
  {
    "username": "张三",
    "phone": "13800138000",
    "password": "password123",
    "confirmPassword": "password123"
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "注册成功",
    "data": {
      "token": "jwt_token_here",
      "user": {
        "id": 1,
        "username": "张三",
        "phone": "13800138000"
      }
    }
  }
  ```

### 诊断记录

#### 保存诊断记录
- **URL**: `/tongue/diagnosis/save`
- **方法**: `POST`
- **认证**: 需要在请求头中添加 `Authorization: Bearer jwt_token_here`
- **请求体**:
  ```json
  {
    "imagePath": "images/tongue1.jpg",
    "gender": "男",
    "age": 30,
    "tongueFeatures": ["舌质红润", "舌苔薄", "舌形正常"],
    "diagnosisResult": {
      "tongueColor": "红润",
      "tongueCoating": "薄白",
      "tongueShape": "正常",
      "sublingualVeins": "正常",
      "constitutionType": "平和质",
      "healthStatus": "健康",
      "suggestions": "保持良好作息"
    }
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "诊断记录保存成功",
    "data": {
      "recordId": 1
    }
  }
  ```

#### 获取诊断历史
- **URL**: `/tongue/diagnosis/history?page=1&limit=10`
- **方法**: `GET`
- **认证**: 需要在请求头中添加 `Authorization: Bearer jwt_token_here`
- **响应**:
  ```json
  {
    "code": 200,
    "message": "获取诊断历史成功",
    "data": {
      "list": [
        {
          "id": 1,
          "imagePath": "images/tongue1.jpg",
          "gender": "男",
          "age": 30,
          "diagnosisDate": "2024-01-01T12:00:00Z",
          "tongueColor": "红润",
          "healthStatus": "健康"
        }
      ],
      "total": 1,
      "page": 1,
      "limit": 10
    }
  }
  ```

#### 获取诊断详情
- **URL**: `/tongue/diagnosis/detail/1`
- **方法**: `GET`
- **认证**: 需要在请求头中添加 `Authorization: Bearer jwt_token_here`
- **响应**:
  ```json
  {
    "code": 200,
    "message": "获取诊断详情成功",
    "data": {
      "id": 1,
      "imagePath": "images/tongue1.jpg",
      "gender": "男",
      "age": 30,
      "diagnosisDate": "2024-01-01T12:00:00Z",
      "tongueFeatures": ["舌质红润", "舌苔薄", "舌形正常"],
      "diagnosisResult": {
        "tongueColor": "红润",
        "tongueCoating": "薄白",
        "tongueShape": "正常",
        "sublingualVeins": "正常",
        "constitutionType": "平和质",
        "healthStatus": "健康",
        "suggestions": "保持良好作息"
      }
    }
  }
  ```

## 数据库设计

### 表结构

1. **users** - 用户表
2. **diagnosis_records** - 诊断记录表
3. **diagnosis_results** - 诊断结果表
4. **tongue_features** - 舌部特征表
5. **diagnosis_features** - 诊断特征关联表

系统启动时会自动创建数据库和表结构，并初始化舌部特征数据。

## 注意事项

1. 确保MySQL服务已启动
2. 数据库配置中的用户名和密码需要根据实际情况修改
3. 在生产环境中，应该使用HTTPS并配置更安全的CORS策略