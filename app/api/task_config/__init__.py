"""
定时任务配置模块 - 读写 scheduled_task 表
"""
from pathlib import Path
from typing import Any

import pymysql

from config import settings

# 任务脚本目录（app/api/task_scripts/，与 task_config 同级）
TASK_SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "task_scripts"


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


def list_available_scripts() -> list[str]:
    """列出 task_scripts 目录下可用的 .py 脚本（排除 __init__.py）"""
    if not TASK_SCRIPTS_DIR.is_dir():
        return []
    result = []
    for p in sorted(TASK_SCRIPTS_DIR.glob("*.py")):
        if p.name != "__init__.py":
            result.append(p.name)
    return result


def list_scheduled_tasks() -> list[dict[str, Any]]:
    """获取定时任务列表，按 sort_order、id 升序"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, name, schedule_type, cron_expression, interval_seconds, task_type, script_path, enable, sort_order
                    FROM scheduled_task
                    ORDER BY sort_order ASC, id ASC
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        result = []
        for row in rows:
            result.append({
                "id": str(row.get("id", "")),
                "name": str(row.get("name") or ""),
                "scheduleType": str(row.get("schedule_type") or "cron"),
                "cronExpression": str(row.get("cron_expression") or ""),
                "intervalSeconds": row.get("interval_seconds"),
                "taskType": str(row.get("task_type") or "inspection"),
                "scriptPath": str(row.get("script_path") or "") if row.get("script_path") else "",
                "enable": bool(row.get("enable", 1)),
            })
        return result
    except Exception:
        return []


def create_scheduled_task(
    name: str,
    schedule_type: str,
    cron_expression: str | None = None,
    interval_seconds: int | None = None,
    task_type: str = "inspection",
    script_path: str | None = None,
    enable: bool = True,
) -> dict[str, Any] | None:
    """新增定时任务"""
    if schedule_type not in ("cron", "interval"):
        return None
    if schedule_type == "cron" and not (cron_expression or "").strip():
        return None
    if schedule_type == "interval" and (interval_seconds is None or interval_seconds < 1):
        return None
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM scheduled_task"
                )
                row = cur.fetchone()
                next_order = int(row["next_order"]) if row else 1
                script = (script_path or "").strip() or None
                cur.execute(
                    """
                    INSERT INTO scheduled_task
                    (name, schedule_type, cron_expression, interval_seconds, task_type, script_path, enable, sort_order)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        name.strip(),
                        schedule_type,
                        (cron_expression or "").strip() or None,
                        interval_seconds if schedule_type == "interval" else None,
                        task_type,
                        script,
                        1 if enable else 0,
                        next_order,
                    ),
                )
                conn.commit()
                new_id = cur.lastrowid
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, schedule_type, cron_expression, interval_seconds, task_type, script_path, enable FROM scheduled_task WHERE id = %s",
                    (new_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "scheduleType": str(row.get("schedule_type") or "cron"),
            "cronExpression": str(row.get("cron_expression") or ""),
            "intervalSeconds": row.get("interval_seconds"),
            "taskType": str(row.get("task_type") or "inspection"),
            "scriptPath": str(row.get("script_path") or "") if row.get("script_path") else "",
            "enable": bool(row.get("enable", 1)),
        }
    except Exception as e:
        print(f"[task_config] create_scheduled_task 失败: {e}", flush=True)
        return None


def update_scheduled_task(
    task_id: int,
    name: str,
    schedule_type: str,
    cron_expression: str | None = None,
    interval_seconds: int | None = None,
    task_type: str = "inspection",
    script_path: str | None = None,
    enable: bool = True,
) -> tuple[dict[str, Any] | None, str | None]:
    """
    更新定时任务。
    返回 (result, error_detail)：成功时 (dict, None)，失败时 (None, "错误描述")。
    """
    if schedule_type not in ("cron", "interval"):
        return None, "调度类型必须为 cron 或 interval"
    if schedule_type == "cron" and not (cron_expression or "").strip():
        return None, "Crontab 格式需填写 Cron 表达式"
    if schedule_type == "interval" and (interval_seconds is None or interval_seconds < 1):
        return None, "间隔秒数必须大于 0"
    try:
        conn = _get_connection()
        try:
            script = (script_path or "").strip() or None
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE scheduled_task
                    SET name = %s, schedule_type = %s, cron_expression = %s, interval_seconds = %s, task_type = %s, script_path = %s, enable = %s
                    WHERE id = %s
                    """,
                    (
                        name.strip(),
                        schedule_type,
                        (cron_expression or "").strip() or None,
                        interval_seconds if schedule_type == "interval" else None,
                        task_type,
                        script,
                        1 if enable else 0,
                        task_id,
                    ),
                )
                conn.commit()
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, schedule_type, cron_expression, interval_seconds, task_type, script_path, enable FROM scheduled_task WHERE id = %s",
                    (task_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None, "任务不存在或已被删除，请刷新列表后重试"
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "scheduleType": str(row.get("schedule_type") or "cron"),
            "cronExpression": str(row.get("cron_expression") or ""),
            "intervalSeconds": row.get("interval_seconds"),
            "taskType": str(row.get("task_type") or "inspection"),
            "scriptPath": str(row.get("script_path") or "") if row.get("script_path") else "",
            "enable": bool(row.get("enable", 1)),
        }, None
    except Exception as e:
        print(f"[task_config] update_scheduled_task 失败: {e}", flush=True)
        return None, f"数据库操作失败：{str(e)}"


def delete_scheduled_task(task_id: int) -> bool:
    """删除定时任务"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM scheduled_task WHERE id = %s", (task_id,))
                conn.commit()
                return cur.rowcount > 0
        finally:
            conn.close()
    except Exception:
        return False
