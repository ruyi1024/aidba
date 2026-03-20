-- 为 scheduled_task 表添加 script_path 字段（表已存在时执行）
-- 在 ai_dba 数据库中执行
-- 若报错「Duplicate column name」，说明列已存在，可忽略

ALTER TABLE scheduled_task
ADD COLUMN script_path VARCHAR(256) NULL DEFAULT NULL
COMMENT '执行的 Python 脚本，相对于 app/api/task_scripts/ 的文件名，如 inspection.py'
AFTER task_type;
