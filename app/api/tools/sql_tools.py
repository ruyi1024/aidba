"""
工具模块 - SQL 相关 LangChain 工具
"""
from langchain_community.agent_toolkits import create_sql_agent
from langchain_community.agent_toolkits.sql.toolkit import SQLDatabaseToolkit

from database import get_db
from model import get_llm


def get_sql_toolkit() -> SQLDatabaseToolkit:
    """获取 SQL 工具包"""
    db = get_db()
    llm = get_llm()
    return SQLDatabaseToolkit(db=db, llm=llm)


def get_sql_tools():
    """获取 SQL 工具列表"""
    toolkit = get_sql_toolkit()
    return toolkit.get_tools()
