-- 数据源类型表 - 支持多种数据库类型
-- 在 ai_dba 数据库（MYSQL_DATABASE 指向的库）中执行
-- 若 ai_dba 不存在，请先执行：CREATE DATABASE IF NOT EXISTS ai_dba;

-- ============================================================
-- 数据源类型表
-- ============================================================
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

-- ============================================================
-- 初始化数据源类型（MySQL 默认第一位）
-- ============================================================
INSERT INTO datasource_type (code, name, default_port, sort_order, enable)
SELECT * FROM (
  SELECT 'mysql' AS code, 'MySQL' AS name, 3306 AS default_port, 1 AS sort_order, 1 AS enable
  UNION ALL SELECT 'greatsql', 'GreatSQL', 3306, 2, 1
  UNION ALL SELECT 'postgresql', 'PostgreSQL', 5432, 3, 1
  UNION ALL SELECT 'doris', 'Doris', 9030, 4, 1
  UNION ALL SELECT 'tidb', 'TiDB', 4000, 5, 1
  UNION ALL SELECT 'clickhouse', 'ClickHouse', 8123, 6, 1
) AS t
WHERE (SELECT COUNT(*) FROM datasource_type) = 0;
