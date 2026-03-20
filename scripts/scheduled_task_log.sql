-- 定时任务执行日志表
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

-- ============================================================
-- 定时任务执行日志表
-- ============================================================
CREATE TABLE IF NOT EXISTS scheduled_task_log (
  id BIGINT NOT NULL AUTO_INCREMENT,
  task_id BIGINT NOT NULL COMMENT '关联 scheduled_task.id',
  task_name VARCHAR(100) NULL DEFAULT NULL COMMENT '任务名称（冗余，便于查询）',
  script_path VARCHAR(256) NULL DEFAULT NULL COMMENT '执行的脚本（冗余）',
  start_time DATETIME(3) NOT NULL COMMENT '开始执行时间',
  end_time DATETIME(3) NULL DEFAULT NULL COMMENT '结束时间',
  status VARCHAR(20) NOT NULL DEFAULT 'running' COMMENT '执行状态：running=执行中, success=成功, failed=失败, timeout=超时',
  execute_log TEXT NULL COMMENT '执行日志（stdout+stderr）',
  duration_ms INT NULL DEFAULT NULL COMMENT '耗时毫秒',
  gmt_create DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '记录创建时间',
  PRIMARY KEY (id),
  INDEX idx_task_id_time (task_id, start_time),
  INDEX idx_status (status),
  INDEX idx_start_time (start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='定时任务执行日志表';
