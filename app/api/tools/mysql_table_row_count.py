"""
MySQL 表行数统计工具
"""
from langchain_core.tools import tool

from database import get_db


def _escape_identifier(name: str) -> str:
    """转义 MySQL 标识符，防止注入"""
    return name.replace("`", "``").replace("\\", "\\\\") if name else ""


@tool
def get_mysql_table_row_count(table_name: str, database: str | None = None) -> str:
    """
    统计指定表的行数（数据量）。
    当用户问「表有多少数据」「数据量」「行数」或进行 SQL 性能分析时使用。
    table_name: 表名，必填。
    database: 数据库名，可选。不填则使用当前连接的数据库。
    """
    db = get_db()
    table_escaped = _escape_identifier(table_name.strip())
    if not table_escaped:
        return "表名不能为空"
    if database:
        db_escaped = _escape_identifier(database.strip())
        full_name = f"`{db_escaped}`.`{table_escaped}`"
    else:
        full_name = f"`{table_escaped}`"
    try:
        result = db.run(f"SELECT COUNT(*) AS row_count FROM {full_name}")
        return str(result).strip() if result else "无法获取行数"
    except Exception as e:
        return f"执行失败: {e}"
