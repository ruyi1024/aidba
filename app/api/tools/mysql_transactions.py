"""
MySQL 事务查询工具 - 查询 InnoDB 活动事务
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_transactions() -> str:
    """
    查询 MySQL 数据库当前的活动事务。
    当用户问「事务」「有哪些事务」「活动事务」「innodb trx」等问题时使用此工具。
    执行 SELECT * FROM information_schema.innodb_trx 获取 InnoDB 未提交事务信息。
    """
    db = get_db()
    result = db.run("SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_query FROM information_schema.innodb_trx")
    return str(result).strip() if result else "当前无活动事务"
