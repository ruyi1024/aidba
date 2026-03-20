#!/usr/bin/env python3
"""
MySQL 监控指标采集脚本

定时任务执行时，遍历 datasource 表中的所有启用数据源，
采集 SHOW GLOBAL STATUS 和部分 SHOW VARIABLES 指标，写入 mysql_metrics 表。

运行方式：python -m task_scripts.mysql_metrics_collector
或由调度器通过 subprocess 调用
"""

import sys
from datetime import datetime
from pathlib import Path

# 确保可导入 app.api 模块
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pymysql

from config import settings
from datasource import get_datasources, get_datasource_credentials


# 采集的 SHOW GLOBAL STATUS 指标
STATUS_KEYS = [
    "Uptime",
    "Threads_connected",
    "Threads_running",
    "Connections",
    "Questions",
    "Slow_queries",
    "Innodb_buffer_pool_read_requests",
    "Innodb_buffer_pool_reads",
    "Innodb_buffer_pool_pages_data",
    "Innodb_buffer_pool_pages_dirty",
    "Innodb_buffer_pool_pages_free",
    "Innodb_buffer_pool_pages_total",
    "Innodb_rows_read",
    "Innodb_rows_inserted",
    "Innodb_rows_updated",
    "Innodb_rows_deleted",
    "Bytes_received",
    "Bytes_sent",
    "Com_select",
    "Com_insert",
    "Com_update",
    "Com_delete",
]

# 采集的 SHOW VARIABLES 指标
VARIABLE_KEYS = [
    "max_connections",
    "version",
]


def _get_ai_dba_conn():
    """获取 ai_dba 数据库连接（用于写入 mysql_metrics）"""
    return pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )


def _connect_target(host: str, port: int) -> pymysql.Connection | None:
    """连接目标 MySQL 实例"""
    creds = get_datasource_credentials(host, port)
    if not creds:
        # 无 datasource 记录时，使用配置中的默认 MySQL 凭证
        creds = {
            "host": settings.mysql_host,
            "port": settings.mysql_port,
            "user": settings.mysql_user,
            "password": settings.mysql_password,
        }
    try:
        return pymysql.connect(
            host=creds["host"],
            port=creds["port"],
            user=creds["user"],
            password=creds["password"],
            charset="utf8mb4",
        )
    except Exception:
        return None


def _fetch_status(conn: pymysql.Connection) -> dict[str, str]:
    """执行 SHOW GLOBAL STATUS，返回 {Variable_name: Value}"""
    result = {}
    with conn.cursor(pymysql.cursors.DictCursor) as cur:
        cur.execute("SHOW GLOBAL STATUS")
        for row in cur.fetchall():
            name = row.get("Variable_name")
            value = row.get("Value")
            if name:
                result[name] = str(value) if value is not None else ""
    return result


def _fetch_variables(conn: pymysql.Connection) -> dict[str, str]:
    """执行 SHOW VARIABLES，返回 {Variable_name: Value}"""
    result = {}
    with conn.cursor(pymysql.cursors.DictCursor) as cur:
        cur.execute("SHOW VARIABLES")
        for row in cur.fetchall():
            name = row.get("Variable_name")
            value = row.get("Value")
            if name:
                result[name] = str(value) if value is not None else ""
    return result


def _collect_from_datasource(
    ai_conn: pymysql.Connection,
    datasource_id: int | None,
    host: str,
    port: int,
    collected_at: datetime,
) -> int:
    """
    从单个数据源采集指标并写入 mysql_metrics。
    返回成功写入的指标条数。
    """
    target = _connect_target(host, port)
    if not target:
        print(f"[mysql_metrics_collector] 无法连接 {host}:{port}", file=sys.stderr)
        return 0

    count = 0
    try:
        status = _fetch_status(target)
        variables = _fetch_variables(target)

        rows = []
        for key in STATUS_KEYS:
            if key in status:
                rows.append((datasource_id, host, port, key, status[key], "status", collected_at))
        for key in VARIABLE_KEYS:
            if key in variables:
                rows.append((datasource_id, host, port, key, variables[key], "variable", collected_at))

        if rows:
            with ai_conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO mysql_metrics (datasource_id, host, port, metric_key, metric_value, metric_type, collected_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    rows,
                )
            ai_conn.commit()
            count = len(rows)
    finally:
        target.close()

    return count


def main() -> int:
    """采集任务入口，返回 0 表示成功，非 0 表示失败"""
    try:
        datasources = get_datasources()
        if not datasources:
            # 无 datasource 表时，使用配置中的默认 MySQL 作为唯一数据源
            from datasource import _fallback_datasources
            datasources = _fallback_datasources()

        collected_at = datetime.now()
        ai_conn = _get_ai_dba_conn()
        total = 0

        try:
            for ds in datasources:
                host = str(ds.get("host") or "127.0.0.1")
                port = int(ds.get("port") or 3306)
                ds_id = ds.get("id")
                n = _collect_from_datasource(ai_conn, ds_id, host, port, collected_at)
                total += n
                if n > 0:
                    print(f"[mysql_metrics_collector] {host}:{port} 采集 {n} 条指标", file=sys.stderr)
        finally:
            ai_conn.close()

        print(f"[mysql_metrics_collector] 完成，共采集 {total} 条指标", file=sys.stderr)
        return 0
    except Exception as e:
        print(f"[mysql_metrics_collector] 错误: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
