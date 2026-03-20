"""
MySQL 状态查询工具 - 执行 SHOW STATUS
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_status(status_pattern: str = "%") -> str:
    """
    查询 MySQL 运行状态（如运行时间、连接数、线程数等）。
    当用户问「启动时间」「运行时间」「连接数」「线程」「压力」「性能」或进行数据库概览时使用。
    status_pattern: 状态名或模糊匹配模式（支持 % 通配符），默认为 % 表示全部。
    常用：Uptime、Threads_connected、Threads_running、Connections、Questions、Slow_queries
    """
    db = get_db()
    safe_pattern = status_pattern.replace("'", "''").replace("\\", "\\\\") if status_pattern else "%"
    result = db.run(f"SHOW STATUS LIKE '{safe_pattern}'")
    return str(result).strip() if result else "未找到匹配的状态"
