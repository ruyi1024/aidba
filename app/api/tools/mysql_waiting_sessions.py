"""
MySQL 等待会话查询工具 - 查询非 Sleep 且执行时长 > 0 的会话
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_waiting_sessions() -> str:
    """
    查询数据库等待会话（排除 Sleep 且 TIME > 0，即正在执行或等待中的会话）。
    当用户问「等待会话」「等待进程」「等待连接」「执行中的会话」时使用此工具。
    执行：SELECT ... FROM information_schema.processlist WHERE command != 'Sleep' AND time > 0
    用于分析当前处于执行或等待状态的会话及潜在阻塞风险。
    """
    db = get_db()
    try:
        result = db.run(
            "SELECT ID, USER, HOST, DB, COMMAND, TIME, STATE, LEFT(INFO, 200) AS INFO "
            "FROM information_schema.processlist WHERE COMMAND != 'Sleep' AND TIME > 0"
        )
        return str(result).strip() if result else "暂无等待会话"
    except Exception as e:
        return f"查询失败: {e}"
