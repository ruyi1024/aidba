# 定时任务脚本目录（中文说明）

将可执行的 Python 脚本放在本目录下。在 **「配置 → 任务」** 中填写脚本文件名（例如 `mysql_metrics_collector.py`），调度器会按 Cron 或间隔配置执行对应脚本。

## 脚本规范

- **入口函数**：`main()`，无参数，返回 `int`（`0` 表示成功）
- **参数**：可通过 `sys.argv` 读取调度器传入的任务上下文（若实现支持）
- **健壮性**：建议捕获异常并写日志，避免进程静默失败

## 内置脚本

| 脚本 | 说明 |
|------|------|
| `inspection.py` | 数据库巡检示例（待实现 / 占位） |
| `mysql_metrics_collector.py` | MySQL 监控指标采集并写入本地库；需先执行 `scripts/mysql_metrics.sql` 建表 |
| `mysql_meta_collector.py` | MySQL 元数据采集（库、表、字段）；需先执行 `scripts/meta_tables.sql` 建表 |

## 示例

```python
# inspection.py
import sys

def main() -> int:
    # 在此实现巡检逻辑
    return 0

if __name__ == "__main__":
    sys.exit(main())
```

## 运行方式

- 在 **`app/api`** 目录下：`python -m task_scripts.mysql_metrics_collector` 或 `python -m task_scripts.mysql_meta_collector`
- 或由调度器通过 **subprocess** 按配置调用

## 定时任务不执行？排查步骤

1. **确认 API 已启动**：调度器随 FastAPI 生命周期启动，需使用例如 `uvicorn main:app` 方式运行服务  
2. **查看调度器状态**：请求 `GET /api/v1/config/scheduler/status`，确认是否在运行及已加载任务数量  
3. **核对任务配置**：任务需 **启用**，且 **执行脚本** 填写正确（如 `mysql_metrics_collector.py`，与文件名一致）  
4. **间隔型任务**：首次触发需等待 **一个完整间隔**（例如 3600 秒则最多等 1 小时）  
5. **控制台输出**：启动时应出现 `[scheduler] 已加载 N 个定时任务`；执行成功时会有 `[scheduler] 任务 X (名称) 执行完成`  

[English README](README.md)
