"""
MySQL 活动会话查询工具 - 查询非 Sleep 状态的活动连接
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_active_sessions() -> str:
    """
    查询数据库活动会话（排除 Sleep 空闲连接）。
    当用户问「活动会话」「活动进程」「活动连接」「非空闲连接」时使用此工具。
    执行：SELECT * FROM information_schema.processlist WHERE command != 'Sleep'
    用于分析当前正在执行的 SQL 及会话风险。
    """
    db = get_db()
    try:
        result = db.run(
            "SELECT ID, USER, HOST, DB, COMMAND, TIME, STATE, LEFT(INFO, 200) AS INFO "
            "FROM information_schema.processlist WHERE COMMAND != 'Sleep'"
        )
        return str(result).strip() if result else "暂无活动会话"
    except Exception as e:
        return f"查询失败: {e}"
