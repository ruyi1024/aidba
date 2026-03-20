"""
MySQL 索引查询工具 - 执行 SHOW INDEX
"""
from langchain_core.tools import tool

from database import get_db


def _escape_identifier(name: str) -> str:
    """转义 MySQL 标识符，防止注入"""
    return name.replace("`", "``").replace("\\", "\\\\") if name else ""


@tool
def get_mysql_show_index(table_name: str, database: str | None = None) -> str:
    """
    查看指定表的索引信息（索引名、列、唯一性、基数等）。
    当用户问「索引」「SHOW INDEX」「表有哪些索引」或进行 SQL 性能分析时使用。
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
        result = db.run(f"SHOW INDEX FROM {full_name}")
        return str(result).strip() if result else "无法获取索引信息"
    except Exception as e:
        return f"执行失败: {e}"
