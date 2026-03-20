"""
数据源类型模块 - 从 datasource_type 表读取支持的数据源类型
"""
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


def list_datasource_types() -> list[dict[str, Any]]:
    """
    获取数据源类型列表，按 sort_order 升序。
    MySQL 默认排在第一位。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, code, name, default_port, sort_order, enable
                    FROM datasource_type
                    WHERE enable = 1
                    ORDER BY sort_order ASC, id ASC
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        return [
            {
                "id": str(row.get("id", "")),
                "code": str(row.get("code") or ""),
                "name": str(row.get("name") or ""),
                "defaultPort": int(row.get("default_port") or 3306),
                "sortOrder": int(row.get("sort_order") or 0),
            }
            for row in rows
        ]
    except Exception:
        return _default_types()


def _default_types() -> list[dict[str, Any]]:
    """表不存在或查询失败时返回默认类型列表"""
    return [
        {"id": "1", "code": "mysql", "name": "MySQL", "defaultPort": 3306, "sortOrder": 1},
        {"id": "2", "code": "greatsql", "name": "GreatSQL", "defaultPort": 3306, "sortOrder": 2},
        {"id": "3", "code": "postgresql", "name": "PostgreSQL", "defaultPort": 5432, "sortOrder": 3},
        {"id": "4", "code": "doris", "name": "Doris", "defaultPort": 9030, "sortOrder": 4},
        {"id": "5", "code": "tidb", "name": "TiDB", "defaultPort": 4000, "sortOrder": 5},
        {"id": "6", "code": "clickhouse", "name": "ClickHouse", "defaultPort": 8123, "sortOrder": 6},
    ]
