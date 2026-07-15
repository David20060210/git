-- ============================================
-- 中医智能诊断系统 - 完整数据库初始化脚本
-- Database: tongue_diagnosis
-- Password: 000595
-- ============================================

CREATE DATABASE IF NOT EXISTS tongue_diagnosis DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tongue_diagnosis;

-- --------------------------------------------
-- 1. 用户表（增加 role 字段支持权限管理）
-- --------------------------------------------
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user','admin') DEFAULT 'user' COMMENT '用户角色：普通用户/管理员',
  gender VARCHAR(10) DEFAULT NULL COMMENT '性别',
  age INT DEFAULT NULL COMMENT '年龄',
  avatar VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
  status TINYINT DEFAULT 1 COMMENT '账号状态：1启用 0禁用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_phone (phone),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- --------------------------------------------
-- 2. 诊断记录表（患者档案核心）
-- --------------------------------------------
DROP TABLE IF EXISTS diagnosis_records;
CREATE TABLE diagnosis_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '患者用户ID',
  record_type ENUM('tongue','voice','face','eye','hand','inquiry','comprehensive') DEFAULT 'tongue' COMMENT '诊断类型',
  image_path VARCHAR(500) DEFAULT NULL COMMENT '图像路径（舌面照）',
  image_path_2 VARCHAR(500) DEFAULT NULL COMMENT '图像路径2（面部照）',
  image_path_3 VARCHAR(500) DEFAULT NULL COMMENT '图像路径3（舌下络脉）',
  audio_path VARCHAR(500) DEFAULT NULL COMMENT '音频路径',
  gender VARCHAR(10) COMMENT '性别',
  age INT COMMENT '年龄',
  score DECIMAL(5,2) DEFAULT 0 COMMENT '综合评分',
  physique_name VARCHAR(50) COMMENT '体质名称',
  main_result TEXT COMMENT '主要诊断结果',
  physique_analysis TEXT COMMENT '体质分析',
  risk_warning TEXT COMMENT '风险预警',
  diagnosis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '诊断时间',
  doctor_notes TEXT COMMENT '医生备注',
  status ENUM('pending','completed','reviewed') DEFAULT 'completed' COMMENT '记录状态',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_record_type (record_type),
  INDEX idx_diagnosis_date (diagnosis_date),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='诊断记录表';

-- --------------------------------------------
-- 3. 诊断结果详情表
-- --------------------------------------------
DROP TABLE IF EXISTS diagnosis_results;
CREATE TABLE diagnosis_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL,
  tongue_color VARCHAR(50) COMMENT '舌质颜色',
  tongue_coating VARCHAR(50) COMMENT '舌苔',
  tongue_shape VARCHAR(50) COMMENT '舌形',
  sublingual_veins VARCHAR(50) COMMENT '舌下络脉',
  constitution_type VARCHAR(50) COMMENT '体质类型',
  health_status VARCHAR(100) COMMENT '健康状态',
  suggestions TEXT COMMENT '调理建议(JSON)',
  features JSON COMMENT '舌象特征分析(JSON)',
  advices JSON COMMENT '个性化健康建议(JSON)',
  FOREIGN KEY (record_id) REFERENCES diagnosis_records(id) ON DELETE CASCADE,
  INDEX idx_record_id (record_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='诊断结果详情表';

-- --------------------------------------------
-- 4. 舌部特征字典表
-- --------------------------------------------
DROP TABLE IF EXISTS tongue_features;
CREATE TABLE tongue_features (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  category VARCHAR(50) NOT NULL,
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='舌部特征字典';

-- --------------------------------------------
-- 5. 诊断特征关联表
-- --------------------------------------------
DROP TABLE IF EXISTS diagnosis_features;
CREATE TABLE diagnosis_features (
  record_id INT NOT NULL,
  feature_id INT NOT NULL,
  PRIMARY KEY (record_id, feature_id),
  FOREIGN KEY (record_id) REFERENCES diagnosis_records(id) ON DELETE CASCADE,
  FOREIGN KEY (feature_id) REFERENCES tongue_features(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='诊断-特征关联';

-- --------------------------------------------
-- 6. 问卷模板表
-- --------------------------------------------
DROP TABLE IF EXISTS wenjuan_templates;
CREATE TABLE wenjuan_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question VARCHAR(500) NOT NULL COMMENT '问题内容',
  question_type VARCHAR(20) DEFAULT 'choice' COMMENT '题型',
  options JSON COMMENT '选项(JSON数组)',
  sort_order INT DEFAULT 0 COMMENT '排序',
  gender_specific VARCHAR(10) DEFAULT NULL COMMENT '性别限定：男/女/NULL通用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='问卷模板表';

-- --------------------------------------------
-- 7. 问卷提交记录表
-- --------------------------------------------
DROP TABLE IF EXISTS wenjuan_submissions;
CREATE TABLE wenjuan_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  gender VARCHAR(10),
  age INT,
  answers JSON COMMENT '答案(JSON)',
  body_main VARCHAR(100) COMMENT '主体体质',
  body_sub VARCHAR(100) COMMENT '兼夹体质',
  result_score JSON COMMENT '体质评分(JSON)',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_submitted_at (submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='问卷提交记录';

-- --------------------------------------------
-- 8. 声音诊断记录表
-- --------------------------------------------
DROP TABLE IF EXISTS voice_records;
CREATE TABLE voice_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  audio_id VARCHAR(50) COMMENT '音频UUID',
  audio_path VARCHAR(500) COMMENT '音频文件路径',
  gender VARCHAR(10),
  age INT,
  duration DECIMAL(5,2) COMMENT '时长(秒)',
  status ENUM('uploaded','analyzing','completed','failed') DEFAULT 'uploaded',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='声音诊断记录';

-- --------------------------------------------
-- 9. 声音分析结果表
-- --------------------------------------------
DROP TABLE IF EXISTS voice_results;
CREATE TABLE voice_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL,
  constitution_type VARCHAR(50),
  symptoms JSON,
  confidence DECIMAL(4,3),
  cough_features JSON,
  tqs_score JSON,
  ai_model VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (record_id) REFERENCES voice_records(id) ON DELETE CASCADE,
  INDEX idx_record_id (record_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='声音分析结果';

-- --------------------------------------------
-- 10. 操作日志表（管理员审计）
-- --------------------------------------------
DROP TABLE IF EXISTS admin_logs;
CREATE TABLE admin_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id INT NOT NULL COMMENT '管理员ID',
  action VARCHAR(100) NOT NULL COMMENT '操作类型',
  target_type VARCHAR(50) COMMENT '操作对象类型',
  target_id INT COMMENT '操作对象ID',
  detail TEXT COMMENT '操作详情',
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_admin_id (admin_id),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员操作日志';

-- --------------------------------------------
-- 初始化舌部特征数据
-- --------------------------------------------
INSERT IGNORE INTO tongue_features (name, category) VALUES
('舌质红润','舌质'),('舌质淡白','舌质'),('舌质红绛','舌质'),('舌质青紫','舌质'),
('舌苔白','舌苔'),('舌苔黄','舌苔'),('舌苔厚','舌苔'),('舌苔薄','舌苔'),
('舌形胖大','舌形'),('舌形瘦薄','舌形'),('有齿痕','舌形'),('无齿痕','舌形'),
('平和质','体质'),('气虚质','体质'),('阳虚质','体质'),('阴虚质','体质'),
('痰湿质','体质'),('湿热质','体质'),('血瘀质','体质'),('气郁质','体质'),('特禀质','体质');

-- --------------------------------------------
-- 初始化问卷模板数据
-- --------------------------------------------
INSERT IGNORE INTO wenjuan_templates (id, question, question_type, options, sort_order, gender_specific) VALUES
(1,'您精力充沛吗？','choice','["没有","很少","有时","经常","总是"]',1,NULL),
(2,'您容易疲乏吗？','choice','["没有","很少","有时","经常","总是"]',2,NULL),
(3,'您说话声音低弱无力吗？','choice','["没有","很少","有时","经常","总是"]',3,NULL),
(4,'您感到闷闷不乐、情绪低沉吗？','choice','["没有","很少","有时","经常","总是"]',4,NULL),
(5,'您比一般人耐受不了寒冷（冬天的寒冷、夏天的冷空调、电扇等）吗？','choice','["没有","很少","有时","经常","总是"]',5,NULL),
(6,'您能适应外界自然和社会环境的变化吗？','choice','["没有","很少","有时","经常","总是"]',6,NULL),
(7,'您容易失眠吗？','choice','["没有","很少","有时","经常","总是"]',7,NULL),
(8,'您容易忘事（健忘）吗？','choice','["没有","很少","有时","经常","总是"]',8,NULL),
(9,'您有黑眼圈吗？','choice','["没有","很少","有时","经常","总是"]',9,NULL),
(10,'您嘴唇颜色偏黯吗？','choice','["没有","很少","有时","经常","总是"]',10,NULL),
(11,'您容易皮肤过敏吗？','choice','["没有","很少","有时","经常","总是"]',11,NULL),
(12,'您的皮肤容易起荨麻疹吗？','choice','["没有","很少","有时","经常","总是"]',12,NULL),
(13,'您的皮肤在不知不觉中会出现青紫瘀斑吗？','choice','["没有","很少","有时","经常","总是"]',13,NULL),
(14,'您有额部油脂分泌多的现象吗？','choice','["没有","很少","有时","经常","总是"]',14,NULL),
(15,'您面部或鼻部有油腻感或者油亮发光吗？','choice','["没有","很少","有时","经常","总是"]',15,NULL),
(16,'您面色偏黄吗？','choice','["没有","很少","有时","经常","总是"]',16,NULL),
(17,'您面部有痤疮吗？','choice','["没有","很少","有时","经常","总是"]',17,NULL),
(18,'您口唇干裂吗？','choice','["没有","很少","有时","经常","总是"]',18,NULL),
(19,'您感到口干咽燥吗？','choice','["没有","很少","有时","经常","总是"]',19,NULL),
(20,'您感到眼睛干涩吗？','choice','["没有","很少","有时","经常","总是"]',20,NULL),
(21,'您感到胸闷或腹部胀满吗？','choice','["没有","很少","有时","经常","总是"]',21,NULL),
(22,'您感到身体沉重不轻松或不爽快吗？','choice','["没有","很少","有时","经常","总是"]',22,NULL),
(23,'您腹部肥满松软吗？','choice','["没有","很少","有时","经常","总是"]',23,NULL),
(24,'您有额部油脂分泌多的现象吗？','choice','["没有","很少","有时","经常","总是"]',24,NULL),
(25,'您吃（喝）凉的东西会感到不舒服或者怕吃（喝）凉东西吗？','choice','["没有","很少","有时","经常","总是"]',25,NULL),
(26,'您受凉或吃（喝）凉的东西后，容易腹泻吗？','choice','["没有","很少","有时","经常","总是"]',26,NULL),
(27,'您小便量多吗？','choice','["没有","很少","有时","经常","总是"]',27,NULL),
(28,'您夜尿多吗？','choice','["没有","很少","有时","经常","总是"]',28,NULL),
(29,'您大便成形吗？','choice','["没有","很少","有时","经常","总是"]',29,NULL),
(30,'您大便干燥吗？','choice','["没有","很少","有时","经常","总是"]',30,NULL),
(31,'您舌质偏黯吗？','choice','["没有","很少","有时","经常","总是"]',31,NULL),
(32,'您舌苔厚腻吗？','choice','["没有","很少","有时","经常","总是"]',32,NULL),
(33,'您的阴囊部位潮湿吗？（限男性回答）','choice','["没有","很少","有时","经常","总是"]',33,'男');

-- --------------------------------------------
-- 初始化默认管理员账号
-- 密码：admin123 (bcrypt hash)
-- --------------------------------------------
INSERT IGNORE INTO users (id, username, phone, password, role) VALUES
(1, '管理员', '13800000000', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin');
