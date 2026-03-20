"""
元数据模块 - 从 meta_table、meta_column 获取表结构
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


def get_schema_context(host: str, port: int | str, database_name: str) -> str:
    """
    从 meta_table 和 meta_column 获取指定库的表结构，返回用于 NL2SQL 的 schema 文本。
    格式：表名(备注) - 字段1(类型,备注), 字段2(...), ...
    """
    port_str = str(port)
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT table_name, table_comment
                    FROM meta_table
                    WHERE host = %s AND port = %s AND database_name = %s AND is_deleted = 0
                    ORDER BY table_name
                    """,
                    (host, port_str, database_name),
                )
                tables = cur.fetchall()

                cur.execute(
                    """
                    SELECT table_name, column_name, data_type, column_comment
                    FROM meta_column
                    WHERE host = %s AND port = %s AND database_name = %s AND is_deleted = 0
                    ORDER BY table_name, ordinal_position
                    """,
                    (host, port_str, database_name),
                )
                columns = cur.fetchall()
        finally:
            conn.close()

        # 按表分组列
        cols_by_table: dict[str, list[dict[str, Any]]] = {}
        for c in columns:
            tn = (c.get("table_name") or c.get("TABLE_NAME") or "").strip()
            if tn:
                cols_by_table.setdefault(tn, []).append(c)

        lines = []
        for t in tables:
            tn = (t.get("table_name") or t.get("TABLE_NAME") or "").strip()
            tc = (t.get("table_comment") or t.get("TABLE_COMMENT") or "").strip()
            if not tn:
                continue
            cols = cols_by_table.get(tn, [])
            col_parts = []
            for c in cols:
                cn = (c.get("column_name") or c.get("COLUMN_NAME") or "").strip()
                dt = (c.get("data_type") or c.get("DATA_TYPE") or "").strip()
                cc = (c.get("column_comment") or c.get("COLUMN_COMMENT") or "").strip()
                part = f"{cn}({dt}{',' + cc if cc else ''})" if (dt or cc) else cn
                col_parts.append(part)
            table_line = tn
            if tc:
                table_line += f"({tc})"
            table_line += " - " + ", ".join(col_parts)
            lines.append(table_line)

        return "\n".join(lines) if lines else ""
    except Exception:
        return ""
