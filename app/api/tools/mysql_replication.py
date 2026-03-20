"""
MySQL 主从复制状态查询工具 - 执行 SHOW SLAVE STATUS
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_replication_status() -> str:
    """
    查询 MySQL 数据库的主从复制/同步状态。
    当用户问「复制状态」「主从状态」「replication 状态」「slave 状态」「同步状态」等问题时使用此工具。
    执行 SHOW SLAVE STATUS 获取从库复制相关信息。
    """
    db = get_db()
    result = db.run("SHOW SLAVE STATUS")
    return str(result).strip() if result else "无法获取复制状态（可能当前实例非从库）"
