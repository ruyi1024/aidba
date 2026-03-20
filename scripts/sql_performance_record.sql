-- SQL 性能评估记录表 - 存储 SQL 性能分析结果
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行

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
