-- 声音诊断系统数据库迁移
-- 文件: 002_voice_tables.sql
-- 说明: 为咳嗽音诊断功能添加数据库表

USE tongue_diagnosis;

-- ============================================
-- 声音诊断记录表
-- ============================================
CREATE TABLE IF NOT EXISTS voice_records (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
    user_id INT NOT NULL COMMENT '用户ID',
    audio_id VARCHAR(50) COMMENT '音频唯一标识(UUID)',
    audio_path VARCHAR(255) COMMENT '音频文件路径',
    gender VARCHAR(10) COMMENT '性别',
    age INT COMMENT '年龄',
    duration DECIMAL(5,2) COMMENT '音频时长(秒)',
    status ENUM('uploaded', 'analyzing', 'completed', 'failed') DEFAULT 'uploaded' COMMENT '处理状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_audio_id (audio_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='声音诊断记录表';

-- ============================================
-- 声音分析结果表
-- ============================================
CREATE TABLE IF NOT EXISTS voice_results (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '结果ID',
    record_id INT NOT NULL COMMENT '记录ID',
    constitution_type VARCHAR(50) COMMENT '体质类型',
    symptoms JSON COMMENT '症状列表(JSON数组)',
    confidence DECIMAL(4,3) COMMENT 'AI置信度(0-1)',
    cough_features JSON COMMENT '咳嗽特征(JSON对象)',
    tqs_score JSON COMMENT 'TQS综合评分(JSON对象)',
    ai_model VARCHAR(100) COMMENT 'AI模型版本',
    analysis_time INT COMMENT '分析耗时(毫秒)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (record_id) REFERENCES voice_records(id) ON DELETE CASCADE,
    INDEX idx_record_id (record_id),
    INDEX idx_constitution (constitution_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='声音分析结果表';

-- ============================================
-- 体质诊断详情表
-- ============================================
CREATE TABLE IF NOT EXISTS constitution_diagnosis (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '诊断ID',
    user_id INT NOT NULL COMMENT '用户ID',
    diagnosis_type ENUM('voice', 'tongue', 'face', 'eye', 'hand', 'inquiry') DEFAULT 'voice' COMMENT '诊断类型',
    constitution_type VARCHAR(50) COMMENT '体质类型',
    constitution_subtype VARCHAR(50) COMMENT '体质亚型',
    severity ENUM('normal', 'mild', 'moderate', 'severe') DEFAULT 'normal' COMMENT '严重程度',
    tqs_score DECIMAL(5,2) COMMENT 'TQS综合评分',
    diagnosis_result JSON COMMENT '完整诊断结果(JSON)',
    suggestions JSON COMMENT '调理建议(JSON数组)',
    doctor_notes TEXT COMMENT '医生备注',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_diagnosis_type (diagnosis_type),
    INDEX idx_constitution (constitution_type),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='体质诊断详情表';

-- ============================================
-- 初始化体质类型字典
-- ============================================
INSERT IGNORE INTO tongue_features (name, category) VALUES 
-- 九种体质类型
('平和质', '体质'),
('气虚质', '体质'),
('阳虚质', '体质'),
('阴虚质', '体质'),
('痰湿质', '体质'),
('湿热质', '体质'),
('血瘀质', '体质'),
('气郁质', '体质'),
('特禀质', '体质');

-- ============================================
-- 创建用于测试的虚拟用户（可选）
-- ============================================
-- INSERT INTO users (username, phone, password) VALUES 
-- ('test_user', '13800138000', '$2a$10$...'); -- 密码: password123
