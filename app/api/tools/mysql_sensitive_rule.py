"""
敏感数据采集配置规则查询工具 - 从本地 sensitive_rule 表获取
"""
from langchain_core.tools import tool

from database import get_local_db


def _escape_sql(s: str) -> str:
    """转义 SQL 字符串中的单引号"""
    return s.replace("'", "''").replace("\\", "\\\\") if s else ""


@tool
def get_mysql_sensitive_rule(
    rule_key: str | None = None,
    rule_name: str | None = None,
    rule_type: str | None = None,
    level: int | None = None,
    status: int | None = None,
    enable: int | None = None,
) -> str:
    """
    查询敏感数据采集的配置规则，数据来源于本地数据库的 sensitive_rule 表。
    当用户问「敏感规则」「采集规则」「脱敏规则」「敏感词规则」「规则配置」时使用此工具。
    rule_key: 可选，按规则 key 过滤
    rule_name: 可选，按规则名称过滤（模糊匹配）
    rule_type: 可选，按规则类型过滤（模糊匹配）
    level: 可选，按级别过滤。0=低敏, 1=高敏
    status: 可选，按状态过滤。0=非敏感, -1=疑似敏感, 1=确认敏感
    enable: 可选，按启用状态过滤。0=禁用, 1=启用
    返回：规则统计及明细列表（含规则类型、key、名称、表达式、级别、状态等）。
    """
    local_db = get_local_db()
    try:
        check = local_db.run(
            "SELECT 1 FROM information_schema.tables "
            "WHERE table_schema = DATABASE() AND table_name = 'sensitive_rule' LIMIT 1"
        )
        if not check or "1" not in str(check):
            return "本地数据库未找到 sensitive_rule 表。"

        conditions = ["1=1"]
        if rule_key:
            conditions.append(f"rule_key = '{_escape_sql(rule_key)}'")
        if rule_name:
            conditions.append(f"rule_name LIKE '%{_escape_sql(rule_name)}%'")
        if rule_type:
            conditions.append(f"rule_type LIKE '%{_escape_sql(rule_type)}%'")
        if level is not None:
            conditions.append(f"level = {int(level)}")
        if status is not None:
            conditions.append(f"status = {int(status)}")
        if enable is not None:
            conditions.append(f"enable = {int(enable)}")

        where_clause = " AND ".join(conditions)

        # level: 0=低敏, 1=高敏; status: 0=非敏感, -1=疑似敏感, 1=确认敏感
        queries = [
            f"SELECT COUNT(*) AS 总规则数, "
            f"SUM(CASE WHEN enable = 1 THEN 1 ELSE 0 END) AS 启用数 "
            f"FROM sensitive_rule WHERE {where_clause}",
            f"SELECT rule_key AS 规则Key, rule_name AS 规则名称, "
            f"LEFT(rule_type, 100) AS 规则类型, rule_express AS 规则表达式, rule_pct AS 阈值, "
            f"CASE level WHEN 0 THEN '低敏' WHEN 1 THEN '高敏' ELSE '-' END AS 级别, "
            f"CASE status WHEN 1 THEN '确认敏感' WHEN -1 THEN '疑似敏感' WHEN 0 THEN '非敏感' ELSE '-' END AS 状态, "
            f"CASE enable WHEN 1 THEN '启用' ELSE '禁用' END AS 启用 "
            f"FROM sensitive_rule WHERE {where_clause} "
            "ORDER BY rule_key LIMIT 100",
        ]

        parts = []
        for sql in queries:
            try:
                r = local_db.run(sql)
                if r:
                    parts.append(str(r).strip())
            except Exception as e:
                parts.append(f"查询失败: {e}")

        return "\n\n".join(parts) if parts else "暂无敏感规则配置"
    except Exception as e:
        return f"查询敏感规则失败: {e}"
