"""
MySQL 用户查询工具 - 执行 SELECT user, host FROM mysql.user
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_users() -> str:
    """
    查询 MySQL 数据库的用户列表信息。
    当用户问「数据库用户」「有哪些用户」「user 列表」「用户账号」等问题时使用此工具。
    执行 SELECT user, host FROM mysql.user 获取用户与主机的对应关系。
    """
    db = get_db()
    result = db.run("SELECT user, host FROM mysql.user")
    return str(result).strip() if result else "无法获取用户信息"
