"""
指标模块 - 从 mysql_metrics 表查询时序数据，供 API 和图表使用
"""
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Any

import pymysql

from config import settings


def _parse_time_point(time_point: str | None) -> tuple[str, str] | None:
    """解析时间点，返回 (start, end) 用于 SQL 查询，±5 分钟。"""
    if not time_point or not str(time_point).strip():
        return None
    s = str(time_point).strip()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M"):
        try:
            dt = datetime.strptime(s, fmt)
            start_dt = dt - timedelta(minutes=5)
            end_dt = dt + timedelta(minutes=5)
            return (start_dt.strftime("%Y-%m-%d %H:%M:%S"), end_dt.strftime("%Y-%m-%d %H:%M:%S"))
        except ValueError:
            continue
    return None


# 用于趋势图的关键指标（数值型）
CHART_METRIC_KEYS = [
    "Threads_connected",
    "Threads_running",
    "Connections",
    "Questions",
    "Slow_queries",
    "Innodb_buffer_pool_read_requests",
    "Innodb_buffer_pool_reads",
    "Com_select",
    "Com_insert",
    "Com_update",
    "Com_delete",
]


def get_metrics_timeseries(host: str, port: int, time_point: str | None = None) -> dict[str, Any]:
    """
    查询指定实例的 mysql_metrics 数据，返回适合前端图表的格式。
    - time_point: 可选，用户指定的时间点，则查询该时间点前后 5 分钟
    - 未指定时，默认查询近 10 分钟
    返回: { "times": [...], "datasets": [{ "metricKey": str, "metricName": str, "values": [...] }] }
    """
    try:
        conn = pymysql.connect(
            host=settings.mysql_host,
            port=settings.mysql_port,
            user=settings.mysql_user,
            password=settings.mysql_password,
            database=settings.mysql_database,
            charset="utf8mb4",
        )
    except Exception as e:
        return {"error": str(e), "times": [], "datasets": []}

    try:
        with conn.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute(
                "SELECT 1 FROM information_schema.tables "
                "WHERE table_schema = %s AND table_name = 'mysql_metrics' LIMIT 1",
                (settings.mysql_database,),
            )
            if not cur.fetchone():
                return {"error": "mysql_metrics 表不存在", "times": [], "datasets": []}

            time_range = _parse_time_point(time_point)
            if time_range:
                start_ts, end_ts = time_range
                cur.execute(
                    """
                    SELECT collected_at, metric_key, metric_value
                    FROM mysql_metrics
                    WHERE host = %s AND port = %s
                      AND collected_at >= %s AND collected_at <= %s
                    ORDER BY collected_at ASC, metric_key ASC
                    """,
                    (host, port, start_ts, end_ts),
                )
            else:
                cur.execute(
                    """
                    SELECT collected_at, metric_key, metric_value
                    FROM mysql_metrics
                    WHERE host = %s AND port = %s
                      AND collected_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
                    ORDER BY collected_at ASC, metric_key ASC
                    """,
                    (host, port),
                )
            rows = cur.fetchall()
    finally:
        conn.close()

    if not rows:
        time_desc = f"时间点 {time_point} 前后 5 分钟" if time_point and _parse_time_point(time_point) else "近 10 分钟"
        return {
            "error": f"实例 {host}:{port} {time_desc}内无采集数据",
            "times": [],
            "datasets": [],
        }

    by_time: dict[str, dict[str, str]] = defaultdict(dict)
    for r in rows:
        t = str(r.get("collected_at", ""))[:19]
        key = str(r.get("metric_key", ""))
        val = r.get("metric_value")
        by_time[t][key] = str(val) if val is not None else "0"

    times = sorted(by_time.keys())
    metric_names = {
        "Threads_connected": "连接数",
        "Threads_running": "运行线程",
        "Connections": "总连接数",
        "Questions": "查询数",
        "Slow_queries": "慢查询数",
        "Innodb_buffer_pool_read_requests": "缓冲池读请求",
        "Innodb_buffer_pool_reads": "缓冲池磁盘读",
        "Com_select": "SELECT 数",
        "Com_insert": "INSERT 数",
        "Com_update": "UPDATE 数",
        "Com_delete": "DELETE 数",
    }

    datasets = []
    for mk in CHART_METRIC_KEYS:
        values = []
        for t in times:
            raw = by_time[t].get(mk, "0")
            try:
                values.append(int(float(raw)))
            except (ValueError, TypeError):
                values.append(0)
        if any(v != 0 for v in values):
            datasets.append({
                "metricKey": mk,
                "metricName": metric_names.get(mk, mk),
                "values": values,
            })

    return {
        "host": host,
        "port": port,
        "times": times,
        "datasets": datasets,
    }
