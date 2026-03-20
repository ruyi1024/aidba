"""
SQL 性能评估记录模块 - 读写 sql_performance_record 表
"""
import re
from typing import Any

import pymysql

from config import settings


def _get_connection():
    """获取连接 ai_dba 的 pymysql 连接"""
    return pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )


def extract_sql_from_message(content: str) -> str:
    """从用户消息中提取 ```sql ... ``` 代码块内的 SQL"""
    if not content:
        return ""
    match = re.search(r"```sql\s*([\s\S]*?)```", content, re.IGNORECASE)
    if match:
        return match.group(1).strip()
    return ""


def insert_sql_performance_record(
    host: str,
    port: int,
    db_name: str,
    sql_text: str,
    result: str,
    user_id: str = "admin",
    accuracy: int | None = None,
) -> bool:
    """
    向 sql_performance_record 表插入一条记录。
    若表不存在则静默忽略。
    """
    if not sql_text.strip():
        return False
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO sql_performance_record
                    (host, port, db_name, sql_text, result, accuracy, user_id)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (host, port, db_name, sql_text, result or "", accuracy, user_id),
                )
            conn.commit()
            return True
        finally:
            conn.close()
    except Exception:
        return False


def list_sql_performance_records(limit: int = 100) -> list[dict[str, Any]]:
    """
    查询 sql_performance_record 表，按 id 倒序。
    返回 id, host, port, db_name, sql_text, result, accuracy, user_id, gmt_create
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, host, port, db_name, sql_text, result, accuracy, user_id, gmt_create
                    FROM sql_performance_record
                    ORDER BY id DESC
                    LIMIT %s
                    """,
                    (limit,),
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        return [dict(row) for row in rows] if rows else []
    except Exception:
        return []
