"""
MySQL 监控指标表结构查询工具 - 仅查询本地 aidba 库中 mysql_metrics 表的结构

用于监控分析任务流程的第一步，不查询其他表。
"""
from langchain_core.tools import tool

from config import settings


@tool
def get_mysql_metrics_schema() -> str:
    """
    查询本地 aidba 数据库中 mysql_metrics 表的结构。
    当用户进行监控指标分析、监控分析、查询监控数据等任务时，应首先调用此工具了解表结构。
    仅查询 mysql_metrics 表，不查询其他表。
    """
    try:
        import pymysql

        conn = pymysql.connect(
            host=settings.mysql_host,
            port=settings.mysql_port,
            user=settings.mysql_user,
            password=settings.mysql_password,
            database=settings.mysql_database,
            charset="utf8mb4",
        )
    except Exception as e:
        return f"连接本地 aidba 数据库失败: {e}"

    try:
        with conn.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute(
                "SELECT 1 FROM information_schema.tables "
                "WHERE table_schema = %s AND table_name = 'mysql_metrics' LIMIT 1",
                (settings.mysql_database,),
            )
            if not cur.fetchone():
                return "本地数据库未找到 mysql_metrics 表，请先执行 scripts/mysql_metrics.sql 建表并配置 MySQL 指标采集定时任务。"

            cur.execute(
                """
                SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_DEFAULT, COLUMN_COMMENT
                FROM information_schema.COLUMNS
                WHERE table_schema = %s AND table_name = 'mysql_metrics'
                ORDER BY ORDINAL_POSITION
                """,
                (settings.mysql_database,),
            )
            rows = cur.fetchall()
    finally:
        conn.close()

    lines = ["## mysql_metrics 表结构\n", "| 列名 | 类型 | 可空 | 键 | 默认 | 注释 |", "|------|------|------|-----|------|------|"]
    for r in rows:
        col = r.get("COLUMN_NAME", "")
        typ = r.get("COLUMN_TYPE", "")
        nullable = r.get("IS_NULLABLE", "")
        key = r.get("COLUMN_KEY", "")
        default = r.get("COLUMN_DEFAULT") or ""
        comment = r.get("COLUMN_COMMENT") or ""
        lines.append(f"| {col} | {typ} | {nullable} | {key} | {default} | {comment} |")

    lines.append("\n**说明**：host、port 标识实例；metric_key 为指标名；metric_value 为指标值；collected_at 为采集时间。")
    return "\n".join(lines)
