"""
MySQL 锁查询工具 - 查询 InnoDB 锁信息
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_locks() -> str:
    """
    查询 MySQL 数据库当前的锁信息。
    当用户问「锁」「有哪些锁」「锁等待」「锁冲突」「deadlock」等问题时使用此工具。
    MySQL 8.0+ 查询 performance_schema.data_locks；若失败则尝试 information_schema.innodb_locks（5.7）。
    """
    db = get_db()
    try:
        result = db.run("SELECT ENGINE_LOCK_ID, ENGINE_TRANSACTION_ID, THREAD_ID, OBJECT_SCHEMA, OBJECT_NAME, LOCK_TYPE, LOCK_MODE, LOCK_STATUS FROM performance_schema.data_locks")
        return str(result).strip() if result else "当前无锁记录"
    except Exception:
        try:
            result = db.run("SELECT * FROM information_schema.innodb_locks")
            return str(result).strip() if result else "当前无锁记录"
        except Exception:
            return "无法查询锁信息（需 MySQL 5.7+ 且具备相应权限）"
