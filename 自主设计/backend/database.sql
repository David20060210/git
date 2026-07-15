-- 中医舌诊系统数据库初始化SQL脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS tongue_diagnosis DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE tongue_diagnosis;

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 创建诊断记录表
CREATE TABLE IF NOT EXISTS diagnosis_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  image_path VARCHAR(255),
  gender VARCHAR(10),
  age INT,
  diagnosis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建诊断结果表
CREATE TABLE IF NOT EXISTS diagnosis_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL,
  tongue_color VARCHAR(50),
  tongue_coating VARCHAR(50),
  tongue_shape VARCHAR(50),
  sublingual_veins VARCHAR(50),
  constitution_type VARCHAR(50),
  health_status VARCHAR(100),
  suggestions TEXT,
  FOREIGN KEY (record_id) REFERENCES diagnosis_records(id) ON DELETE CASCADE
);

-- 创建舌部特征表
CREATE TABLE IF NOT EXISTS tongue_features (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  category VARCHAR(50) NOT NULL
);

-- 创建诊断特征关联表
CREATE TABLE IF NOT EXISTS diagnosis_features (
  record_id INT NOT NULL,
  feature_id INT NOT NULL,
  PRIMARY KEY (record_id, feature_id),
  FOREIGN KEY (record_id) REFERENCES diagnosis_records(id) ON DELETE CASCADE,
  FOREIGN KEY (feature_id) REFERENCES tongue_features(id)
);

-- 初始化舌部特征数据
INSERT IGNORE INTO tongue_features (name, category) VALUES 
('舌质红润', '舌质'),
('舌质淡白', '舌质'),
('舌质红绛', '舌质'),
('舌质青紫', '舌质'),
('舌苔白', '舌苔'),
('舌苔黄', '舌苔'),
('舌苔厚', '舌苔'),
('舌苔薄', '舌苔'),
('舌形胖大', '舌形'),
('舌形瘦薄', '舌形'),
('有齿痕', '舌形'),
('无齿痕', '舌形');

-- 创建索引优化查询性能
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_diagnosis_records_user_id ON diagnosis_records(user_id);
CREATE INDEX idx_diagnosis_records_diagnosis_date ON diagnosis_records(diagnosis_date);
CREATE INDEX idx_diagnosis_results_record_id ON diagnosis_results(record_id);
CREATE INDEX idx_tongue_features_category ON tongue_features(category);
CREATE INDEX idx_diagnosis_features_record_id ON diagnosis_features(record_id);
CREATE INDEX idx_diagnosis_features_feature_id ON diagnosis_features(feature_id);

-- 显示创建的表结构
SHOW TABLES;

-- 显示初始化的舌部特征数据
SELECT * FROM tongue_features;