"""
MySQL 版本查询工具 - 执行 SELECT VERSION()
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_version() -> str:
    """
    查询当前连接的 MySQL 数据库版本。
    当用户问「数据库版本」「MySQL 版本」「数据库是什么版本」等问题时使用此工具。
    执行 SELECT VERSION() 获取版本号。
    """
    db = get_db()
    result = db.run("SELECT VERSION()")
    return str(result).strip() if result else "无法获取版本信息"
