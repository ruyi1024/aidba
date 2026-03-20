-- MySQL 监控指标采集存储表
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

-- ============================================================
-- MySQL 监控指标表（时序数据，按数据源+采集时间存储）
-- ============================================================
CREATE TABLE IF NOT EXISTS mysql_metrics (
  id BIGINT NOT NULL AUTO_INCREMENT,
  datasource_id BIGINT NULL DEFAULT NULL COMMENT '关联 datasource.id，可为空（如使用默认数据源）',
  host VARCHAR(100) NOT NULL COMMENT 'MySQL 主机',
  port INT NOT NULL DEFAULT 3306 COMMENT 'MySQL 端口',
  metric_key VARCHAR(128) NOT NULL COMMENT '指标名，如 Uptime、Threads_connected',
  metric_value TEXT NULL COMMENT '指标值',
  metric_type VARCHAR(32) NOT NULL DEFAULT 'status' COMMENT 'status=SHOW STATUS, variable=SHOW VARIABLES',
  collected_at DATETIME(3) NOT NULL COMMENT '采集时间',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '记录创建时间',
  PRIMARY KEY (id),
  INDEX idx_datasource_time (datasource_id, collected_at),
  INDEX idx_host_port_time (host, port, collected_at),
  INDEX idx_metric_time (metric_key, collected_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='MySQL 监控指标采集表';
