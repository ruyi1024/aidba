"""
MySQL 执行计划工具 - 执行 EXPLAIN
"""
from langchain_core.tools import tool

from database import get_db
from model.llm_sanitizer import _extract_sql_from_text


@tool
def get_mysql_explain(sql: str) -> str:
    """
    获取 SQL 的执行计划（EXPLAIN 结果）。
    当用户需要分析 SQL 性能、查看执行计划、优化 SQL 时使用。
    输入：完整的 SELECT 语句（不含 EXPLAIN 关键字）。
    """
    db = get_db()
    raw = (sql or "").strip()
    if not raw:
        return "SQL 不能为空"
    # 模型常把系统规则/Markdown 拼进 sql，与 sanitizer 共用提取逻辑
    sql = (_extract_sql_from_text(raw) or "").strip()
    if not sql:
        return (
            "无法从输入中识别有效的 SELECT 语句（需含 SELECT … FROM …）。"
            "请只传入一条查询 SQL，不要附加规则说明或 Markdown。"
        )
    sql_upper = sql.upper()
    if sql_upper.startswith("EXPLAIN"):
        pass  # 已包含 EXPLAIN
    elif sql_upper.startswith("SELECT"):
        sql = f"EXPLAIN {sql}"
    else:
        return "仅支持 SELECT 语句的执行计划分析"
    try:
        result = db.run(sql)
        return str(result).strip() if result else "无法获取执行计划"
    except Exception as e:
        return f"执行失败: {e}"
