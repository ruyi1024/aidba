-- 配置存储表 - 模型、邮箱、任务等配置
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

-- ============================================================
-- 1. 模型配置表（多模型）
-- ============================================================
CREATE TABLE IF NOT EXISTS llm_model (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '模型展示名称，如 DeepSeek、Ollama',
  api_base VARCHAR(512) NOT NULL COMMENT 'API 地址，如 https://api.deepseek.com/v1',
  api_key VARCHAR(512) NULL DEFAULT NULL COMMENT 'API Key，Ollama 等本地模型可空',
  model_name VARCHAR(128) NOT NULL COMMENT '模型标识，如 deepseek-chat、llama3、qwen-turbo',
  is_default TINYINT NOT NULL DEFAULT 0 COMMENT '是否默认模型 0=否 1=是',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '排序，越小越靠前',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用 0=禁用 1=启用',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  INDEX idx_llm_model_default (is_default),
  INDEX idx_llm_model_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='LLM 模型配置表';

-- ============================================================
-- 2. 定时任务表（多任务，支持 cron 与间隔秒数）
-- ============================================================
CREATE TABLE IF NOT EXISTS scheduled_task (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '任务名称，如：数据库巡检',
  schedule_type VARCHAR(20) NOT NULL COMMENT '调度类型：cron= crontab 格式，interval= 间隔秒数',
  cron_expression VARCHAR(128) NULL DEFAULT NULL COMMENT 'Cron 表达式，如 0 */6 * * *',
  interval_seconds INT NULL DEFAULT NULL COMMENT '间隔秒数，如 3600',
  task_type VARCHAR(50) NOT NULL DEFAULT 'inspection' COMMENT '任务类型：inspection=巡检',
  script_path VARCHAR(256) NULL DEFAULT NULL COMMENT '执行的 Python 脚本，相对于 app/api/task_scripts/ 的文件名，如 inspection.py',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用 0=禁用 1=启用',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '排序',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  INDEX idx_scheduled_task_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='定时任务配置表';

-- 若表在添加 script_path 之前已创建，请执行 scripts/add_task_script_path.sql
-- 用户表：执行 scripts/users.sql
-- MySQL 监控指标表：执行 scripts/mysql_metrics.sql
-- 定时任务执行日志表：执行 scripts/scheduled_task_log.sql
-- 数据源类型表：执行 scripts/datasource_type.sql

-- ============================================================
-- 3. 系统配置表（邮箱等 key-value）
-- config_key 示例：email
-- config_value 为 JSON 字符串
-- ============================================================
CREATE TABLE IF NOT EXISTS system_config (
  id BIGINT NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(64) NOT NULL COMMENT '配置键，如 email、task',
  config_value TEXT NULL COMMENT '配置值 JSON，如 {"smtpHost":"","smtpPort":"465",...}',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_system_config_key (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统配置表';

-- ============================================================
-- 初始化预设模型（仅当表为空时执行）
-- ============================================================
INSERT INTO llm_model (name, api_base, api_key, model_name, is_default, sort_order)
SELECT * FROM (
  SELECT 'DeepSeek' AS name, 'https://api.deepseek.com/v1' AS api_base, '' AS api_key, 'deepseek-chat' AS model_name, 1 AS is_default, 1 AS sort_order
  UNION ALL SELECT 'OpenAI', 'https://api.openai.com/v1', '', 'gpt-4', 0, 2
  UNION ALL SELECT 'Ollama', 'http://localhost:11434/v1', '', 'llama3', 0, 3
  UNION ALL SELECT '阿里百炼', 'https://dashscope.aliyuncs.com/compatible-mode/v1', '', 'qwen-turbo', 0, 4
) AS t
WHERE (SELECT COUNT(*) FROM llm_model) = 0;

-- ============================================================
-- 初始化系统配置占位（不存在则插入）
-- ============================================================
INSERT IGNORE INTO system_config (config_key, config_value) VALUES
  ('email', '{"smtpHost":"","smtpPort":"465","email":"","password":""}');
