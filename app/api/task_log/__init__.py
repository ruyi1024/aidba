"""
定时任务执行日志 - 读写 scheduled_task_log 表
"""
from datetime import datetime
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
            now = datetime.utcnow()
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO scheduled_task_log (task_id, task_name, script_path, start_time, status)
                    VALUES (%s, %s, %s, %s, 'running')
                    """,
                    (task_id, task_name, script_path, now),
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
                    SET end_time = NOW(3), status = %s, execute_log = %s,
                        duration_ms = TIMESTAMPDIFF(SECOND, start_time, NOW(3)) * 1000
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
                result.append({
                    "id": str(row.get("id", "")),
                    "taskId": str(row.get("task_id", "")),
                    "taskName": str(row.get("task_name") or ""),
                    "scriptPath": str(row.get("script_path") or ""),
                    "startTime": row.get("start_time").isoformat() if hasattr(row.get("start_time"), "isoformat") else str(row.get("start_time") or ""),
                    "endTime": row.get("end_time").isoformat() if row.get("end_time") and hasattr(row.get("end_time"), "isoformat") else (str(row.get("end_time")) if row.get("end_time") else ""),
                    "status": str(row.get("status") or ""),
                    "executeLog": str(row.get("execute_log") or ""),
                    "durationMs": row.get("duration_ms"),
                    "gmtCreate": row.get("gmt_create").isoformat() if hasattr(row.get("gmt_create"), "isoformat") else str(row.get("gmt_create") or ""),
                })
            return result
        finally:
            conn.close()
    except Exception:
        return []
