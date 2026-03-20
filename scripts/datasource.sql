-- 数据源存储表 - 存储数据库连接信息
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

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
