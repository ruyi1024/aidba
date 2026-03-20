"""
MySQL 监控指标分析工具 - 从本地 aidba 库的 mysql_metrics 表查询指标并分析

连接环境变量配置的本地 aidba 数据库，按当前选择实例的 host:port 过滤。
支持按时间点（前后5分钟）或默认近10分钟查询。
"""
from datetime import datetime

from langchain_core.tools import tool

from config import settings
from database import get_request_datasource


def _parse_time_point(time_point: str | None) -> tuple[str, str] | None:
    """
    解析用户指定的时间点，返回 (start, end) 的 SQL 可用的时间字符串。
    若解析失败或 time_point 为空，返回 None 表示使用默认近10分钟。
    """
    from datetime import timedelta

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


@tool
def get_mysql_metrics_analysis(time_point: str | None = None) -> str:
    """
    查询并分析当前选择实例的 MySQL 监控指标。
    数据来源于本地 aidba 数据库的 mysql_metrics 表（由定时任务采集）。
    - time_point：可选，用户指定的时间点（如 "2025-03-16 10:30:00"），则查询该时间点前后 5 分钟数据
    - 未指定 time_point 时，默认查询当前时间近 10 分钟数据
    当用户问「监控指标分析」「监控分析」「查询监控数据」「性能趋势」时使用此工具。
    需先选择数据源，否则无法确定要分析的实例。仅查询 mysql_metrics 表，不做其他无关表查询。
    """
    ds = get_request_datasource()
    if not ds:
        return "未指定数据源，请先在对话中选择要分析的 MySQL 实例。"

    host = str(ds.get("host") or "127.0.0.1")
    port = int(ds.get("port") or 3306)

    try:
        import pymysql

        conn = pymysql.connect(
            host=settings.mysql_host,
            port=settings.mysql_port,
            user=settings.mysql_user,
            password=settings.mysql_password,
            database=settings.mysql_database,
            charset="utf8mb4",
        )
    except Exception as e:
        return f"连接本地 aidba 数据库失败: {e}"

    try:
        with conn.cursor(pymysql.cursors.DictCursor) as cur:
            # 检查 mysql_metrics 表是否存在
            cur.execute(
                "SELECT 1 FROM information_schema.tables "
                "WHERE table_schema = %s AND table_name = 'mysql_metrics' LIMIT 1",
                (settings.mysql_database,),
            )
            if not cur.fetchone():
                return "本地数据库未找到 mysql_metrics 表，请先配置 MySQL 指标采集定时任务。"

            time_range = _parse_time_point(time_point)
            if time_range:
                start_ts, end_ts = time_range
                cur.execute(
                    """
                    SELECT collected_at, metric_key, metric_value, metric_type
                    FROM mysql_metrics
                    WHERE host = %s AND port = %s
                      AND collected_at >= %s AND collected_at <= %s
                    ORDER BY collected_at ASC, metric_key ASC
                    """,
                    (host, port, start_ts, end_ts),
                )
                time_desc = f"时间点 {time_point} 前后 5 分钟"
            else:
                cur.execute(
                    """
                    SELECT collected_at, metric_key, metric_value, metric_type
                    FROM mysql_metrics
                    WHERE host = %s AND port = %s
                      AND collected_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
                    ORDER BY collected_at ASC, metric_key ASC
                    """,
                    (host, port),
                )
                time_desc = "近 10 分钟"
            rows = cur.fetchall()
    finally:
        conn.close()

    if not rows:
        return (
            f"实例 {host}:{port} {time_desc}内无采集数据。"
            "请确认已配置 MySQL 指标采集定时任务并已执行。"
        )

    try:
        # 按采集时间分组，便于分析趋势
        from collections import defaultdict

        by_time: dict[str, list[dict]] = defaultdict(list)
        for r in rows:
            t = str(r.get("collected_at", ""))[:19]
            by_time[t].append(r)

        lines = [f"## 实例 {host}:{port} {time_desc}监控指标\n"]
        lines.append(f"采集点数: {len(by_time)} 个时间点，共 {len(rows)} 条指标\n")

        # 汇总关键指标的最新值
        latest_time = max(by_time.keys()) if by_time else ""
        if latest_time:
            latest_metrics = {r["metric_key"]: r["metric_value"] for r in by_time[latest_time]}
            lines.append(f"### 最新采集时间: {latest_time}\n")
            key_metrics = [
                "Uptime",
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
            for k in key_metrics:
                if k in latest_metrics:
                    lines.append(f"- {k}: {latest_metrics[k]}")

        # 异常检测：最小值、最大值、是否掉0、波动情况
        if len(by_time) > 1:
            lines.append("\n### 异常检测提示（请结合指标含义分析是否有问题）\n")
            anomaly_metrics = [
                ("Threads_connected", "连接数", "掉0可能表示连接被清空或实例重启"),
                ("Threads_running", "运行线程", "掉0表示无活跃查询，峰值过高可能表示并发压力大"),
                ("Questions", "查询总数", "累计值，掉0表示实例重启"),
                ("Slow_queries", "慢查询数", "累计值，持续增长需关注"),
                ("Connections", "总连接数", "累计值，掉0表示实例重启"),
                ("Com_select", "SELECT 数", "累计值，掉0表示实例重启"),
            ]
            for metric_key, metric_name, hint in anomaly_metrics:
                nums = []
                for t in sorted(by_time.keys()):
                    for r in by_time[t]:
                        if r.get("metric_key") == metric_key:
                            try:
                                nums.append(int(float(str(r.get("metric_value", "0")))))
                            except (ValueError, TypeError):
                                nums.append(0)
                            break
                if nums:
                    mn, mx = min(nums), max(nums)
                    avg_val = sum(nums) // len(nums)
                    dropped_zero = 0 in nums
                    has_drop = any(nums[i] > nums[i + 1] for i in range(len(nums) - 1))
                    has_peak = mx > avg_val * 1.5 if avg_val > 0 else False
                    has_valley = mn < avg_val * 0.5 if avg_val > 0 and mn != mx else False
                    flags = []
                    if dropped_zero:
                        flags.append("【掉0】")
                    if has_drop:
                        flags.append("【数值回落】")
                    if has_peak and mx != mn:
                        flags.append("【有峰值】")
                    if has_valley and mn > 0:
                        flags.append("【有低谷】")
                    if not flags:
                        flags.append("【正常】")
                    lines.append(f"- {metric_name}({metric_key}): 最小={mn}, 最大={mx}, 均值={avg_val} {''.join(flags)} | {hint}")

        lines.append("\n请立即基于以上数据输出指标异常分析报告（异常识别、指标解读、问题判断与建议），并输出趋势图表数据说明。")
        return "\n".join(lines)
    except Exception as e:
        return f"查询 mysql_metrics 失败: {e}"
