-- ============================================================================
-- AI-DBA 应用库表结构（DDL）
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若库不存在：CREATE DATABASE IF NOT EXISTS ai_dba; USE ai_dba;
-- 执行顺序：先本文件，再 scripts/02_seed_data.sql
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `password` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `chinese_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `admin` tinyint(1) NULL DEFAULT 0,
  `remark` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `created_at` datetime(3) NULL DEFAULT NULL,
  `updated_at` datetime(3) NULL DEFAULT NULL,
  `last_login` timestamp NULL DEFAULT NULL COMMENT '最后登录时间',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `idx_users_username`(`username` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 1 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户基本信息' ROW_FORMAT = Dynamic;

-- ---------------------------------------------------------------------------
-- 2. datasource_type
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS datasource_type (
  id BIGINT NOT NULL AUTO_INCREMENT,
  code VARCHAR(50) NOT NULL COMMENT '类型编码，如 mysql、postgresql',
  name VARCHAR(100) NOT NULL COMMENT '展示名称',
  default_port INT NOT NULL DEFAULT 3306 COMMENT '默认端口',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '排序，越小越靠前',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用 0=禁用 1=启用',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_datasource_type_code (code),
  INDEX idx_datasource_type_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='数据源类型表';

-- ---------------------------------------------------------------------------
-- 3. datasource
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS datasource (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NULL DEFAULT NULL COMMENT '数据源名称，用于前端展示',
  host VARCHAR(100) NOT NULL COMMENT '主机地址',
  port INT NOT NULL DEFAULT 3306 COMMENT '端口',
  `user` VARCHAR(64) NOT NULL COMMENT '用户名',
  pass VARCHAR(256) NOT NULL COMMENT '密码',
  datasource_type VARCHAR(50) NOT NULL DEFAULT 'mysql' COMMENT '数据源类型',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用 0=禁用 1=启用',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (id),
  INDEX idx_datasource_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='数据源连接信息表';

-- ---------------------------------------------------------------------------
-- 4. llm_model / scheduled_task / system_config
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS llm_model (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '模型展示名称，如 DeepSeek、Ollama',
  api_base VARCHAR(512) NOT NULL COMMENT 'API 地址',
  api_key VARCHAR(512) NULL DEFAULT NULL COMMENT 'API Key',
  model_name VARCHAR(128) NOT NULL COMMENT '模型标识',
  is_default TINYINT NOT NULL DEFAULT 0 COMMENT '是否默认模型 0=否 1=是',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '排序，越小越靠前',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用 0=禁用 1=启用',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  INDEX idx_llm_model_default (is_default),
  INDEX idx_llm_model_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='LLM 模型配置表';

CREATE TABLE IF NOT EXISTS scheduled_task (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '任务名称',
  schedule_type VARCHAR(20) NOT NULL COMMENT '调度类型：cron / interval',
  cron_expression VARCHAR(128) NULL DEFAULT NULL COMMENT 'Cron 表达式',
  interval_seconds INT NULL DEFAULT NULL COMMENT '间隔秒数',
  task_type VARCHAR(50) NOT NULL DEFAULT 'inspection' COMMENT '任务类型',
  script_path VARCHAR(256) NULL DEFAULT NULL COMMENT 'Python 脚本，相对于 app/api/task_scripts/',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '排序',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  INDEX idx_scheduled_task_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='定时任务配置表';

CREATE TABLE IF NOT EXISTS system_config (
  id BIGINT NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(64) NOT NULL COMMENT '配置键，如 email',
  config_value TEXT NULL COMMENT '配置值 JSON',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  gmt_modified DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_system_config_key (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统配置表';

-- ---------------------------------------------------------------------------
-- 5. 元数据表（与 task_scripts/mysql_meta_collector.py 配套）
-- 使用 IF NOT EXISTS，避免重复执行时清空数据
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `meta_database` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `datasource_type` varchar(50) NULL DEFAULT NULL,
  `host` varchar(100) NULL DEFAULT NULL,
  `port` varchar(10) NULL DEFAULT NULL,
  `database_name` varchar(50) NULL DEFAULT NULL,
  `schema_name` varchar(50) NULL DEFAULT NULL,
  `characters` varchar(50) NULL DEFAULT NULL,
  `alias_name` varchar(50) NULL DEFAULT NULL,
  `app_name` varchar(50) NULL DEFAULT NULL,
  `app_desc` varchar(50) NULL DEFAULT NULL,
  `app_owner` varchar(50) NULL DEFAULT NULL,
  `app_owner_email` varchar(50) NULL DEFAULT NULL,
  `app_owner_phone` varchar(50) NULL DEFAULT NULL,
  `is_deleted` bigint NULL DEFAULT 0,
  `gmt_created` datetime(3) NULL DEFAULT NULL,
  `gmt_updated` datetime(3) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_meta_database_datasource_type` (`datasource_type`),
  INDEX `idx_host_port` (`host`, `port`),
  INDEX `idx_meta_database_database_name` (`database_name`),
  INDEX `idx_meta_database_created_at` (`gmt_created`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='元数据库信息表';

CREATE TABLE IF NOT EXISTS `meta_table` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `datasource_type` varchar(50) NULL DEFAULT NULL,
  `host` varchar(100) NULL DEFAULT NULL,
  `port` varchar(10) NULL DEFAULT NULL,
  `database_name` varchar(50) NULL DEFAULT NULL,
  `table_type` varchar(50) NULL DEFAULT NULL,
  `table_name` varchar(50) NULL DEFAULT NULL,
  `table_comment` varchar(50) NULL DEFAULT NULL,
  `ai_comment` varchar(50) NULL DEFAULT NULL,
  `ai_fixed` int NULL DEFAULT 0 COMMENT '0-待审核，1-未应用，2-已应用',
  `characters` varchar(50) NULL DEFAULT NULL,
  `is_deleted` tinyint NULL DEFAULT 0,
  `gmt_created` datetime(3) NULL DEFAULT NULL,
  `gmt_updated` datetime(3) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_host_port` (`host`, `port`),
  INDEX `idx_meta_table_database_name` (`database_name`),
  INDEX `idx_meta_table_table_name_x` (`table_name`),
  INDEX `idx_meta_table_created_at` (`gmt_created`),
  INDEX `idx_meta_table_datasource_type` (`datasource_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='元数据表';

CREATE TABLE IF NOT EXISTS `meta_column` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `datasource_type` varchar(50) NULL DEFAULT NULL,
  `host` varchar(100) NULL DEFAULT NULL,
  `port` varchar(10) NULL DEFAULT NULL,
  `database_name` varchar(50) NULL DEFAULT NULL,
  `table_name` varchar(50) NULL DEFAULT NULL,
  `column_name` varchar(50) NULL DEFAULT NULL,
  `column_comment` varchar(50) NULL DEFAULT NULL,
  `ai_comment` varchar(50) NULL DEFAULT NULL,
  `ai_fixed` int NULL DEFAULT 0,
  `data_type` varchar(50) NULL DEFAULT NULL,
  `is_nullable` varchar(50) NULL DEFAULT NULL,
  `default_value` varchar(50) NULL DEFAULT NULL,
  `ordinal_position` bigint NULL DEFAULT 0,
  `characters` varchar(100) NULL DEFAULT NULL,
  `is_deleted` tinyint NULL DEFAULT 0,
  `gmt_created` datetime(3) NULL DEFAULT NULL,
  `gmt_updated` datetime(3) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_meta_column_database_name` (`database_name`),
  INDEX `idx_meta_column_table_name_x` (`table_name`),
  INDEX `idx_meta_column_column_name` (`column_name`),
  INDEX `idx_meta_column_created_at` (`gmt_created`),
  INDEX `idx_meta_column_datasource_type` (`datasource_type`),
  INDEX `idx_host_port` (`host`, `port`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='元数据列定义表';

-- ---------------------------------------------------------------------------
-- 6. mysql_metrics
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mysql_metrics (
  id BIGINT NOT NULL AUTO_INCREMENT,
  datasource_id BIGINT NULL DEFAULT NULL COMMENT '关联 datasource.id',
  host VARCHAR(100) NOT NULL COMMENT 'MySQL 主机',
  port INT NOT NULL DEFAULT 3306 COMMENT 'MySQL 端口',
  metric_key VARCHAR(128) NOT NULL COMMENT '指标名',
  metric_value TEXT NULL COMMENT '指标值',
  metric_type VARCHAR(32) NOT NULL DEFAULT 'status' COMMENT 'status=SHOW STATUS, variable=SHOW VARIABLES',
  collected_at DATETIME(3) NOT NULL COMMENT '采集时间',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '记录创建时间',
  PRIMARY KEY (id),
  INDEX idx_datasource_time (datasource_id, collected_at),
  INDEX idx_host_port_time (host, port, collected_at),
  INDEX idx_metric_time (metric_key, collected_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='MySQL 监控指标采集表';

-- ---------------------------------------------------------------------------
-- 7. sql_performance_record
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sql_performance_record (
  id BIGINT NOT NULL AUTO_INCREMENT,
  host VARCHAR(100) NOT NULL COMMENT '数据源主机',
  port INT NOT NULL DEFAULT 3306 COMMENT '数据源端口',
  db_name VARCHAR(128) NOT NULL COMMENT '数据库名',
  sql_text TEXT NOT NULL COMMENT 'SQL 语句',
  result LONGTEXT NULL COMMENT '性能分析结果',
  accuracy TINYINT NULL DEFAULT NULL COMMENT '准确率评分 0-10',
  user_id VARCHAR(64) NULL DEFAULT NULL COMMENT '用户ID',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (id),
  INDEX idx_sql_perf_host_port (host, port),
  INDEX idx_sql_perf_user (user_id),
  INDEX idx_sql_perf_create (gmt_create)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='SQL性能评估记录表';

-- ---------------------------------------------------------------------------
-- 8. scheduled_task_log（依赖 scheduled_task 概念上的 task_id）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS scheduled_task_log (
  id BIGINT NOT NULL AUTO_INCREMENT,
  task_id BIGINT NOT NULL COMMENT '关联 scheduled_task.id',
  task_name VARCHAR(100) NULL DEFAULT NULL COMMENT '任务名称',
  script_path VARCHAR(256) NULL DEFAULT NULL COMMENT '执行的脚本',
  start_time DATETIME(3) NOT NULL COMMENT '开始执行时间',
  end_time DATETIME(3) NULL DEFAULT NULL COMMENT '结束时间',
  status VARCHAR(20) NOT NULL DEFAULT 'running' COMMENT 'running/success/failed/timeout',
  execute_log TEXT NULL COMMENT '执行日志',
  duration_ms INT NULL DEFAULT NULL COMMENT '耗时毫秒',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '记录创建时间',
  PRIMARY KEY (id),
  INDEX idx_task_id_time (task_id, start_time),
  INDEX idx_status (status),
  INDEX idx_start_time (start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='定时任务执行日志表';

-- ---------------------------------------------------------------------------
-- 9. 敏感元数据 / 规则（get_mysql_sensitive_meta / get_mysql_sensitive_rule）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sensitive_meta (
  id BIGINT NOT NULL AUTO_INCREMENT,
  datasource_type VARCHAR(50) NULL DEFAULT NULL COMMENT '数据源类型',
  host VARCHAR(100) NULL DEFAULT NULL,
  port VARCHAR(20) NULL DEFAULT NULL,
  database_name VARCHAR(128) NULL DEFAULT NULL,
  table_name VARCHAR(128) NULL DEFAULT NULL,
  table_comment VARCHAR(500) NULL DEFAULT NULL,
  column_name VARCHAR(128) NULL DEFAULT NULL,
  column_comment VARCHAR(500) NULL DEFAULT NULL,
  rule_type VARCHAR(100) NULL DEFAULT NULL,
  rule_key VARCHAR(128) NULL DEFAULT NULL,
  rule_name VARCHAR(200) NULL DEFAULT NULL,
  sensitive_count INT NULL DEFAULT 0,
  simple_count INT NULL DEFAULT 0,
  level TINYINT NULL DEFAULT 1 COMMENT '1=低敏,2=高敏',
  status INT NULL DEFAULT 0 COMMENT '0=非敏感,-1=疑似敏感,1=确认敏感',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  INDEX idx_sensitive_meta_host_port (host, port),
  INDEX idx_sensitive_meta_db_table (database_name, table_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='敏感字段元数据';

CREATE TABLE IF NOT EXISTS sensitive_rule (
  id BIGINT NOT NULL AUTO_INCREMENT,
  rule_key VARCHAR(128) NOT NULL COMMENT '规则唯一键',
  rule_name VARCHAR(200) NULL DEFAULT NULL,
  rule_type VARCHAR(200) NULL DEFAULT NULL,
  rule_express TEXT NULL COMMENT '规则表达式',
  rule_pct VARCHAR(50) NULL DEFAULT NULL COMMENT '阈值等',
  level TINYINT NULL DEFAULT 0 COMMENT '0=低敏,1=高敏',
  status INT NULL DEFAULT 0 COMMENT '0=非敏感,-1=疑似敏感,1=确认敏感',
  enable TINYINT NOT NULL DEFAULT 1 COMMENT '0=禁用,1=启用',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_sensitive_rule_key (rule_key),
  INDEX idx_sensitive_rule_enable (enable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='敏感采集规则配置';

-- ============================================================================
-- 以下为「旧库升级」可选脚本（scheduled_task 在极旧版本无 script_path 时执行）
-- 若报错 Duplicate column，说明列已存在，可忽略。
-- ============================================================================
-- ALTER TABLE scheduled_task
-- ADD COLUMN script_path VARCHAR(256) NULL DEFAULT NULL
-- COMMENT '执行的 Python 脚本，相对于 app/api/task_scripts/ 的文件名'
-- AFTER task_type;
