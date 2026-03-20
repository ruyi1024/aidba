-- 元数据采集存储表 - 数据库、表、字段元数据
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

-- ============================================================
-- meta_database 元数据库信息表
-- ============================================================
DROP TABLE IF EXISTS `meta_database`;
CREATE TABLE `meta_database` (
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

-- ============================================================
-- meta_table 元数据表
-- ============================================================
DROP TABLE IF EXISTS `meta_table`;
CREATE TABLE `meta_table` (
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

-- ============================================================
-- meta_column 元数据列定义表
-- ============================================================
DROP TABLE IF EXISTS `meta_column`;
CREATE TABLE `meta_column` (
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
