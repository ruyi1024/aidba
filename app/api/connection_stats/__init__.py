"""
连接与会话统计 - 供 API 与 Agent 工具复用
"""
from typing import Any

import pymysql

from config import settings


def fetch_connection_stats_for_instance(datasource: dict[str, Any]) -> dict[str, Any]:
    """
    读取 max_connections、Threads_connected、活动连接数、等待连接数。
    datasource: name, host, port, user, password, database（与工作台/Agent 一致）
    """
    host = str(datasource.get("host") or "127.0.0.1")
    port = int(datasource.get("port") or 3306)
    user = str(datasource.get("user") or settings.mysql_user)
    password = str(datasource.get("password") or settings.mysql_password)
    db = str(datasource.get("database") or settings.mysql_database)

    conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=db,
        charset="utf8mb4",
    )
    try:
        with conn.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute("SHOW VARIABLES LIKE 'max_connections'")
            row = cur.fetchone()
            max_conn = int(row["Value"]) if row and row.get("Value") is not None else 0

            cur.execute("SHOW GLOBAL STATUS LIKE 'Threads_connected'")
            row = cur.fetchone()
            threads_connected = int(row["Value"]) if row and row.get("Value") is not None else 0

            cur.execute(
                "SELECT COUNT(*) AS c FROM information_schema.processlist WHERE COMMAND != 'Sleep'"
            )
            active = int(cur.fetchone()["c"])

            cur.execute(
                "SELECT COUNT(*) AS c FROM information_schema.processlist "
                "WHERE COMMAND != 'Sleep' AND TIME > 0"
            )
            waiting = int(cur.fetchone()["c"])

        available = max(0, max_conn - threads_connected)
        usage_pct = round((threads_connected / max_conn) * 100, 2) if max_conn > 0 else 0.0
        available_pct = round((available / max_conn) * 100, 2) if max_conn > 0 else 0.0

        return {
            "host": host,
            "port": port,
            "maxConnections": max_conn,
            "threadsConnected": threads_connected,
            "activeSessions": active,
            "waitingSessions": waiting,
            "availableConnections": available,
            "usagePercent": usage_pct,
            "availablePercent": available_pct,
        }
    finally:
        conn.close()
