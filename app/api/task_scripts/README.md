# 定时任务脚本目录

将可执行的 Python 脚本放在此目录下，在「任务配置」中填写脚本文件名（如 `mysql_metrics_collector.py`），调度器会按配置的时间执行对应脚本。

## 脚本规范

- 入口为 `main()` 函数，无参数，返回 `int`（0 表示成功）
- 可通过 `sys.argv` 获取任务上下文（若调度器传入）
- 建议捕获异常并记录日志

## 内置脚本

| 脚本 | 说明 |
|------|------|
| `inspection.py` | 数据库巡检示例（待实现） |
| `mysql_metrics_collector.py` | MySQL 监控指标采集，需先执行 `scripts/mysql_metrics.sql` 建表 |
| `mysql_meta_collector.py` | MySQL 元数据采集（数据库、表、字段），需先执行 `scripts/meta_tables.sql` 建表 |

## 示例

```python
# inspection.py
import sys

def main() -> int:
    # 实现巡检逻辑
    return 0

if __name__ == "__main__":
    sys.exit(main())
```

## 运行方式

- 在 `app/api` 目录下运行：`python -m task_scripts.mysql_metrics_collector` 或 `python -m task_scripts.mysql_meta_collector`
- 或由调度器通过 subprocess 调用

## 定时任务不执行？排查步骤

1. **确认 API 服务已启动**：调度器随 API 启动，需用 `uvicorn main:app` 运行
2. **检查调度器状态**：访问 `GET /api/v1/config/scheduler/status` 查看是否运行及已加载任务数
3. **确认任务配置**：任务需「启用」且已填写「执行脚本」（如 `mysql_metrics_collector.py`）
4. **间隔任务**：首次执行需等待一个周期（如 3600 秒则等 1 小时）
5. **查看控制台**：启动时应看到 `[scheduler] 已加载 N 个定时任务`，执行时会打印 `[scheduler] 任务 X (名称) 执行完成`
