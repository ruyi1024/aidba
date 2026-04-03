-- ============================================================================
-- AI-DBA 初始化数据（DML）
-- 在已执行 scripts/01_schema.sql 之后，在同一数据库中执行
-- 设计为可重复执行：空表才批量插入，或 INSERT IGNORE
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 数据源类型（仅表为空时插入）
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 预设 LLM 模型（仅表为空时插入）
-- ---------------------------------------------------------------------------
INSERT INTO llm_model (name, api_base, api_key, model_name, is_default, sort_order)
SELECT * FROM (
  SELECT 'DeepSeek' AS name, 'https://api.deepseek.com/v1' AS api_base, '' AS api_key, 'deepseek-chat' AS model_name, 0 AS is_default, 1 AS sort_order
  UNION ALL SELECT 'OpenAI', 'https://api.openai.com/v1', '', 'gpt-4', 0, 2
  UNION ALL SELECT 'Ollama', 'http://localhost:11434/v1', '', 'llama3', 0, 3
  UNION ALL SELECT '阿里百炼', 'https://dashscope.aliyuncs.com/compatible-mode/v1', '', 'qwen-turbo', 0, 4
) AS t
WHERE (SELECT COUNT(*) FROM llm_model) = 0;

-- ---------------------------------------------------------------------------
-- 系统配置占位（不存在则插入）
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO system_config (config_key, config_value) VALUES
  ('email', '{"smtpHost":"","smtpPort":"465","email":"","password":""}'),
  ('llm_defaults', '{"workbenchModelId":"1","sqlPerformanceModelId":"1"}');
