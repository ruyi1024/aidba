"""
定时任务执行日志 - 读写 scheduled_task_log 表

时间与耗时均使用 MySQL UTC_TIMESTAMP(3)，避免 start_time（原先用 UTC）与 end_time（若用 NOW 则为
会话本地时区）混用导致 duration_ms 固定偏差约 8 小时等问题。
"""
from typing import Any

import pymysql

from config import settings


def _utc_naive_datetime_to_api_iso(value: Any) -> str:
    """
    库中 start_time / end_time 按 UTC 写入（UTC_TIMESTAMP），pymysql 读出为无时区 datetime。
    若仅 isoformat() 无后缀，浏览器会当作本地时间解析，在东八区等会偏 8 小时；此处补 Z 表示 UTC。
    """
    if value is None:
        return ""
    if hasattr(value, "isoformat"):
        body = value.isoformat(sep="T")
        if body.endswith("+00:00"):
            return body[:-6] + "Z"
        return f"{body}Z"
    return str(value or "")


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


def insert_task_log_start(
    task_id: int,
    task_name: str,
    script_path: str,
) -> int | None:
    """
    插入任务开始日志，返回 log_id。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO scheduled_task_log (task_id, task_name, script_path, start_time, status)
                    VALUES (%s, %s, %s, UTC_TIMESTAMP(3), 'running')
                    """,
                    (task_id, task_name, script_path),
                )
                conn.commit()
                return cur.lastrowid
        finally:
            conn.close()
    except Exception as e:
        print(f"[task_log] insert_task_log_start 失败: {e}", flush=True)
        return None


def update_task_log_finish(
    log_id: int,
    status: str,  # success | failed | timeout
    execute_log: str | None = None,
) -> bool:
    """
    更新任务结束日志。
    """
    if status not in ("success", "failed", "timeout"):
        status = "failed"
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE scheduled_task_log
                    SET end_time = UTC_TIMESTAMP(3), status = %s, execute_log = %s,
                        duration_ms = TIMESTAMPDIFF(MICROSECOND, start_time, UTC_TIMESTAMP(3)) DIV 1000
                    WHERE id = %s
                    """,
                    (status, (execute_log or "")[:65535], log_id),
                )
                conn.commit()
                return cur.rowcount > 0
        finally:
            conn.close()
    except Exception as e:
        print(f"[task_log] update_task_log_finish 失败: {e}", flush=True)
        return False


def list_task_logs(
    task_id: int | None = None,
    status: str | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    """
    查询任务执行日志，按 start_time 倒序。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                sql = """
                    SELECT id, task_id, task_name, script_path, start_time, end_time, status, execute_log, duration_ms, gmt_create
                    FROM scheduled_task_log
                    WHERE 1=1
                """
                params = []
                if task_id is not None:
                    sql += " AND task_id = %s"
                    params.append(task_id)
                if status:
                    sql += " AND status = %s"
                    params.append(status)
                sql += " ORDER BY start_time DESC LIMIT %s"
                params.append(limit)
                cur.execute(sql, params)
                rows = cur.fetchall()
            result = []
            for row in rows:
                gmt = row.get("gmt_create")
                result.append({
                    "id": str(row.get("id", "")),
                    "taskId": str(row.get("task_id", "")),
                    "taskName": str(row.get("task_name") or ""),
                    "scriptPath": str(row.get("script_path") or ""),
                    "startTime": _utc_naive_datetime_to_api_iso(row.get("start_time")),
                    "endTime": _utc_naive_datetime_to_api_iso(row.get("end_time")),
                    "status": str(row.get("status") or ""),
                    "executeLog": str(row.get("execute_log") or ""),
                    "durationMs": row.get("duration_ms"),
                    "gmtCreate": gmt.isoformat(sep="T") if hasattr(gmt, "isoformat") else str(gmt or ""),
                })
            return result
        finally:
            conn.close()
    except Exception:
        return []
