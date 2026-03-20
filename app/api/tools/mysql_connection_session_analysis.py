"""
连接会话分析 - 合并活动/等待会话，输出 max_connections、总连接、活动、等待及分析指引
"""
from langchain_core.tools import tool

from database import get_request_datasource
from connection_stats import fetch_connection_stats_for_instance


@tool
def get_mysql_connection_session_analysis() -> str:
    """
    连接会话综合分析：读取 max_connections、当前总连接数(Threads_connected)、活动连接数、等待连接数，供生成分析结论。
    当用户问「连接会话分析」「活动会话」「等待会话」「活动连接」「等待连接」「会话分析」「连接数」等时使用此工具（替代分别调用活动/等待会话工具）。
    需先选择数据源。返回数据含可用连接占比、已用连接占比等，须在回复中给出分析结论；右侧面板将展示核心指标图表。
    """
    ds = get_request_datasource()
    if not ds:
        return "未指定数据源，请先在对话中选择 MySQL 实例。"

    try:
        s = fetch_connection_stats_for_instance(ds)
    except Exception as e:
        return f"查询连接与会话信息失败: {e}"

    max_c = s["maxConnections"]
    total = s["threadsConnected"]
    active = s["activeSessions"]
    waiting = s["waitingSessions"]
    avail = s["availableConnections"]
    use_pct = s["usagePercent"]
    avail_pct = s["availablePercent"]
    host = str(s.get("host", ""))
    port = int(s.get("port", 3306))

    lines = [
        f"## 实例 {host}:{port} 连接与会话快照",
        "",
        "| 指标 | 数值 | 说明 |",
        "|------|------|------|",
        f"| max_connections | {max_c} | 允许的最大连接数 |",
        f"| 当前总连接数 (Threads_connected) | {total} | 已建立的客户端连接总数 |",
        f"| 活动连接数 | {active} | COMMAND ≠ Sleep，非空闲会话 |",
        f"| 等待/执行中会话数 | {waiting} | 非 Sleep 且 TIME>0，可能含锁等待 |",
        f"| 可用连接槽位 | {avail} | max_connections − 当前总连接 |",
        f"| 连接槽位使用率 | {use_pct}% | 总连接 / max_connections |",
        f"| 可用槽位占比 | {avail_pct}% | 可用 / max_connections |",
        "",
        "### 分析要点（请在回复中展开）",
        "- **连接总数与容量**：总连接是否接近 max_connections（如 >80% 需关注）；可用占比是否健康。",
        "- **活动会话**：活动数异常高可能表示突发查询、长事务或未释放连接。",
        "- **等待会话**：等待数持续偏高可能表示锁竞争、慢 SQL 或 MDL 等待，可结合 STATE 进一步排查。",
        "- 右侧面板已用柱状图展示 max_connections、总连接、活动、等待等核心指标。",
    ]
    return "\n".join(lines)
