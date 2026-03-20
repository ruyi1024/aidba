"""
MySQL 变量查询工具 - 执行 SHOW VARIABLES
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_variable(variable_pattern: str = "%") -> str:
    """
    查询 MySQL 数据库的系统变量。
    当用户问「变量」「variable」「max_connections」「某个配置」等问题时使用此工具。
    variable_pattern: 变量名或模糊匹配模式（支持 % 通配符），默认为 % 表示全部变量。
    例如：max_connections、innodb%、character%
    """
    db = get_db()
    safe_pattern = variable_pattern.replace("'", "''").replace("\\", "\\\\") if variable_pattern else "%"
    result = db.run(f"SHOW VARIABLES LIKE '{safe_pattern}'")
    return str(result).strip() if result else "未找到匹配的变量"
