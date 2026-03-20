# Scheduled task scripts

Place executable Python scripts in this directory. In **Task configuration** (Settings), set the script file name (e.g. `mysql_metrics_collector.py`). The scheduler runs the script according to the configured schedule.

## Script conventions

- Entry point: `main()` — no arguments, returns `int` (`0` = success)
- Optional task context via `sys.argv` (if the scheduler passes it)
- Catch exceptions and log appropriately

## Built-in scripts

| Script | Description |
|--------|-------------|
| `inspection.py` | Sample DB inspection (placeholder / TBD) |
| `mysql_metrics_collector.py` | Collects MySQL metrics into `mysql_metrics`; run `scripts/mysql_metrics.sql` first |
| `mysql_meta_collector.py` | Collects MySQL metadata (DBs, tables, columns); run `scripts/meta_tables.sql` first |

## Example

```python
# inspection.py
import sys

def main() -> int:
    # Implement inspection logic
    return 0

if __name__ == "__main__":
    sys.exit(main())
```

## How to run

- From `app/api`: `python -m task_scripts.mysql_metrics_collector` or `python -m task_scripts.mysql_meta_collector`
- Or invoked by the scheduler via subprocess

## Tasks not running? Checklist

1. **API is up** — the scheduler starts with the API; use e.g. `uvicorn main:app`
2. **Scheduler status** — `GET /api/v1/config/scheduler/status` — running and job count
3. **Task settings** — task **enabled** and **script path** set (e.g. `mysql_metrics_collector.py`)
4. **Interval jobs** — first run waits one full interval (e.g. 3600 s ⇒ 1 hour)
5. **Console logs** — on start you should see `[scheduler] 已加载 N 个定时任务`; on run, `[scheduler] 任务 X (名称) 执行完成`

[中文版说明 (简体中文)](README.zh.md)
