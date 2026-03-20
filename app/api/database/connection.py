"""
数据库连接模块 - MySQL 连接与 SQLDatabase 封装
"""
from contextlib import contextmanager
from contextvars import ContextVar
from typing import Any, Generator

from langchain_community.utilities.sql_database import SQLDatabase

from config import settings

# 请求级当前数据库（用于按数据源切换）
_current_db: ContextVar[SQLDatabase | None] = ContextVar("current_db", default=None)
# 请求级当前数据源（host, port 等，供 mysql_metrics 等工具使用）
_current_datasource: ContextVar[dict[str, Any] | None] = ContextVar("current_datasource", default=None)


def _build_uri(host: str, port: int, user: str, password: str, database: str) -> str:
    return f"mysql+pymysql://{user}:{password}@{host}:{port}/{database}"


def _create_sql_db(uri: str | None = None) -> SQLDatabase:
    """创建 LangChain SQLDatabase 实例"""
    u = uri or settings.mysql_uri
    return SQLDatabase.from_uri(
        u,
        sample_rows_in_table_info=3,
        include_tables=None,
    )


def _create_sql_db_for_datasource(datasource: dict[str, Any]) -> SQLDatabase:
    """根据数据源（name, host, port）创建连接，user/password/database 来自配置"""
    host = str(datasource.get("host") or "127.0.0.1")
    port = int(datasource.get("port") or 3306)
    user = str(datasource.get("user") or settings.mysql_user)
    password = str(datasource.get("password") or settings.mysql_password)
    database = str(datasource.get("database") or settings.mysql_database)
    uri = _build_uri(host, port, user, password, database)
    return _create_sql_db(uri)


_db: SQLDatabase | None = None
_local_db: SQLDatabase | None = None


def get_local_db() -> SQLDatabase:
    """
    获取本地/应用数据库连接（用于 sensitive_meta 等元数据表）。
    始终使用配置中的 mysql_uri，不受请求级数据源影响。
    """
    global _local_db
    if _local_db is None:
        _local_db = _create_sql_db()
    return _local_db


def get_db(datasource: dict[str, Any] | None = None) -> SQLDatabase:
    """
    获取数据库连接。
    - 若传入 datasource，返回该数据源对应的连接。
    - 若当前请求已设置过数据源（通过 set_request_db），返回请求级连接。
    - 否则返回默认单例连接。
    """
    if datasource:
        return _create_sql_db_for_datasource(datasource)
    current = _current_db.get()
    if current is not None:
        return current
    global _db
    if _db is None:
        _db = _create_sql_db()
    return _db


def set_request_db(db: SQLDatabase) -> "object":
    """设置当前请求使用的数据库，返回 token 用于 reset_request_db"""
    return _current_db.set(db)


def reset_request_db(token: object) -> None:
    """恢复请求级数据库上下文"""
    _current_db.reset(token)


def set_request_datasource(datasource: dict[str, Any] | None) -> "object":
    """设置当前请求的数据源（host, port 等），返回 token 用于 reset_request_datasource"""
    return _current_datasource.set(datasource)


def reset_request_datasource(token: object) -> None:
    """恢复请求级数据源上下文"""
    _current_datasource.reset(token)


def get_request_datasource() -> dict[str, Any] | None:
    """获取当前请求的数据源（host, port 等），无则返回 None"""
    return _current_datasource.get()


def init_db() -> SQLDatabase:
    """初始化数据库连接"""
    global _db
    _db = _create_sql_db()
    return _db


def list_databases(datasource: dict[str, Any]) -> list[str]:
    """根据数据源 host、port 获取该 MySQL 实例下的数据库列表（排除系统库）"""
    import pymysql
    host = str(datasource.get("host") or "127.0.0.1")
    port = int(datasource.get("port") or 3306)
    user = str(datasource.get("user") or settings.mysql_user)
    password = str(datasource.get("password") or settings.mysql_password)
    conn = pymysql.connect(host=host, port=port, user=user, password=password)
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT schema_name FROM information_schema.schemata "
                        "WHERE schema_name NOT IN ('information_schema','performance_schema','mysql','sys') "
                        "ORDER BY schema_name")
            return [row[0] for row in cur.fetchall()]
    finally:
        conn.close()


@contextmanager
def db_session() -> Generator[SQLDatabase, None, None]:
    """数据库会话上下文"""
    db = get_db()
    try:
        yield db
    finally:
        pass
