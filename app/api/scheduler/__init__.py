"""
定时任务调度器 - 根据 scheduled_task 配置执行脚本
"""
import subprocess
import sys
from pathlib import Path

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger

from task_config import TASK_SCRIPTS_DIR, list_scheduled_tasks
from task_log import insert_task_log_start, update_task_log_finish

_scheduler: BackgroundScheduler | None = None
_api_dir = Path(__file__).resolve().parent.parent
_last_task_signature: str | None = None  # 用于检测配置是否变化，避免频繁重置导致间隔任务无法执行


def _run_script(task_id: int, task_name: str, script_path: str) -> None:
    """执行任务脚本（subprocess），并写入 scheduled_task_log"""
    if not script_path or not script_path.strip():
        print(f"[scheduler] 任务 {task_id} ({task_name}) 未配置脚本，跳过", file=sys.stderr)
        return
    script_name = script_path.strip()
    if not script_name.endswith(".py"):
        script_name = f"{script_name}.py"
    script_file = TASK_SCRIPTS_DIR / script_name
    if not script_file.exists():
        print(f"[scheduler] 任务 {task_id} ({task_name}) 脚本不存在: {script_name}", file=sys.stderr)
        return
    module_name = f"task_scripts.{script_name[:-3]}"
    log_id = insert_task_log_start(task_id, task_name, script_name)
    log_lines = []
    try:
        result = subprocess.run(
            [sys.executable, "-m", module_name],
            cwd=str(_api_dir),
            capture_output=True,
            text=True,
            timeout=600,
        )
        if result.stdout:
            log_lines.append(result.stdout)
        if result.stderr:
            log_lines.append(result.stderr)
        log_text = "\n".join(log_lines).strip() or None
        if result.returncode != 0:
            print(
                f"[scheduler] 任务 {task_id} ({task_name}) 执行失败 exit={result.returncode}: {result.stderr}",
                file=sys.stderr,
            )
            if log_id:
                update_task_log_finish(log_id, "failed", log_text)
        else:
            print(f"[scheduler] 任务 {task_id} ({task_name}) 执行完成", file=sys.stderr)
            if log_id:
                update_task_log_finish(log_id, "success", log_text)
    except subprocess.TimeoutExpired:
        print(f"[scheduler] 任务 {task_id} ({task_name}) 执行超时", file=sys.stderr)
        if log_id:
            update_task_log_finish(log_id, "timeout", "执行超时")
    except Exception as e:
        print(f"[scheduler] 任务 {task_id} ({task_name}) 执行异常: {e}", file=sys.stderr)
        if log_id:
            update_task_log_finish(log_id, "failed", str(e))


def _task_signature(tasks: list) -> str:
    """生成任务配置签名，用于检测是否有变化"""
    import json
    sig = [(t.get("id"), t.get("enable"), t.get("scheduleType"), t.get("cronExpression"), t.get("intervalSeconds"), t.get("scriptPath")) for t in tasks]
    return json.dumps(sig, sort_keys=True)


def _refresh_jobs() -> None:
    """从数据库重新加载任务并更新调度。仅当配置变化时才重置任务，避免每 60 秒重置导致间隔任务无法执行。"""
    global _scheduler, _last_task_signature
    if _scheduler is None:
        return
    tasks = list_scheduled_tasks()
    new_sig = _task_signature(tasks)
    if new_sig == _last_task_signature:
        return  # 配置未变化，不重置任务
    _last_task_signature = new_sig
    # 移除所有现有任务（含 refresh_config），重新加载
    _scheduler.remove_all_jobs()
    added = 0
    for t in tasks:
        if not t.get("enable", True):
            continue
        script_path = str(t.get("scriptPath") or "").strip()
        if not script_path:
            continue
        task_id = int(t.get("id", 0))
        name = str(t.get("name") or "")
        schedule_type = t.get("scheduleType") or "cron"
        job_id = f"task_{task_id}"

        def _make_callback(tid: int, tname: str, sp: str):
            def _cb():
                _run_script(tid, tname, sp)

            return _cb

        try:
            if schedule_type == "cron":
                cron_expr = str(t.get("cronExpression") or "").strip()
                if not cron_expr:
                    continue
                trigger = CronTrigger.from_crontab(cron_expr)
                _scheduler.add_job(
                    _make_callback(task_id, name, script_path),
                    trigger=trigger,
                    id=job_id,
                    replace_existing=True,
                )
                added += 1
            else:
                sec = t.get("intervalSeconds") or 3600
                if sec < 1:
                    sec = 3600
                _scheduler.add_job(
                    _make_callback(task_id, name, script_path),
                    trigger=IntervalTrigger(seconds=sec),
                    id=job_id,
                    replace_existing=True,
                )
                added += 1
        except Exception as e:
            print(f"[scheduler] 添加任务 {task_id} ({name}) 失败: {e}", file=sys.stderr)

    if added > 0:
        print(f"[scheduler] 已加载 {added} 个定时任务", file=sys.stderr)
    elif tasks:
        print(
            "[scheduler] 有任务但未加载（请检查：1.任务已启用 2.已配置执行脚本）",
            file=sys.stderr,
        )

    # 添加配置重载任务（每 60 秒检查一次，仅配置变化时才真正重置）
    _scheduler.add_job(
        _refresh_jobs,
        trigger=IntervalTrigger(seconds=60),
        id="refresh_config",
        replace_existing=True,
    )


def start_scheduler() -> None:
    """启动调度器"""
    global _scheduler
    if _scheduler is not None:
        return
    _scheduler = BackgroundScheduler()
    _scheduler.start()
    _refresh_jobs()
    print("[scheduler] 定时任务调度器已启动", file=sys.stderr)


def shutdown_scheduler() -> None:
    """关闭调度器"""
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        print("[scheduler] 定时任务调度器已关闭", file=sys.stderr)


def run_task_now(task_id: int) -> bool:
    """立即执行指定任务（用于手动触发），返回是否找到并执行"""
    tasks = list_scheduled_tasks()
    for t in tasks:
        if int(t.get("id", 0)) == task_id:
            name = str(t.get("name") or "")
            script_path = str(t.get("scriptPath") or "").strip()
            _run_script(task_id, name, script_path)
            return True
    return False
