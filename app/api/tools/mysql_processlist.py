"""
MySQL 进程/会话/连接查询工具 - 执行 SHOW PROCESSLIST
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_processlist() -> str:
    """
    查询 MySQL 数据库的当前会话、进程、连接信息。
    当用户问「进程列表」「会话」「连接」「processlist」「有哪些连接」等问题时使用此工具。
    执行 SHOW PROCESSLIST 获取当前所有数据库连接及执行状态。
    """
    db = get_db()
    result = db.run("SHOW PROCESSLIST")
    return str(result).strip() if result else "暂无活动连接"
