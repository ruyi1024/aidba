"""
MySQL 表结构查询工具 - 执行 DESC/DESCRIBE
"""
from langchain_core.tools import tool

from database import get_db


def _escape_identifier(name: str) -> str:
    """转义 MySQL 标识符，防止注入"""
    return name.replace("`", "``").replace("\\", "\\\\") if name else ""


@tool
def get_mysql_desc_table(table_name: str, database: str | None = None) -> str:
    """
    查看指定表的字段结构（列名、类型、是否可空、键、默认值等）。
    当用户问「表结构」「desc 表」「表有哪些字段」「字段列表」「DESCRIBE」等问题时使用此工具。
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
        result = db.run(f"DESCRIBE {full_name}")
        return str(result).strip() if result else "无法获取表结构"
    except Exception as e:
        return f"执行失败: {e}"
