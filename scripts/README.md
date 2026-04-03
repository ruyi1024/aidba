# 数据库脚本说明

## 推荐使用（新部署）

在目标库（如 `ai_dba`）中按顺序执行：

1. **`01_schema.sql`** — 全部表结构（DDL）
2. **`02_seed_data.sql`** — 初始化数据（数据源类型、默认 LLM 列表、`system_config` 占位等）

管理员账号请使用 `app/api/seed_admin_user.py`（不在 SQL 种子中写死密码）。

## 旧脚本（单文件）

历史上分散的 `users.sql`、`config.sql`、`meta_tables.sql` 等已合并进上述两个文件。仓库中保留的同名文件仅为跳转说明，请以 `01` / `02` 为准。

## 旧库升级

若 `scheduled_task` 表缺少 `script_path` 列，可在执行 `01_schema.sql` 后查看文件末尾注释中的可选 `ALTER`，或使用 MySQL 客户端按需执行。
