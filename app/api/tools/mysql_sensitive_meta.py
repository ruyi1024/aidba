"""
数据库表字段敏感信息查询工具 - 从本地 sensitive_meta 表获取并分析敏感字段
"""
from langchain_core.tools import tool

from database import get_local_db


def _escape_sql(s: str) -> str:
    """转义 SQL 字符串中的单引号"""
    return s.replace("'", "''").replace("\\", "\\\\") if s else ""


@tool
def get_mysql_sensitive_meta(
    host: str | None = None,
    port: str | None = None,
    database_name: str | None = None,
    table_name: str | None = None,
    rule_type: str | None = None,
    status: int | None = None,
) -> str:
    """
    查询数据库和表的敏感字段情况，数据来源于本地数据库的 sensitive_meta 表。
    当用户问「敏感字段」「敏感信息」「敏感数据」「数据脱敏」「哪些字段敏感」时使用此工具。
    host: 可选，按数据源 host 过滤
    port: 可选，按数据源 port 过滤
    database_name: 可选，按数据库名过滤
    table_name: 可选，按表名过滤
    rule_type: 可选，按脱敏规则类型过滤（如：手机号、身份证、姓名、邮箱等）
    status: 可选，按状态过滤。0=非敏感, -1=疑似敏感, 1=确认敏感。不传则查全部。
    返回：敏感字段统计、按库/表/规则类型的分布，以及明细列表。
    """
    local_db = get_local_db()
    try:
        # 检查表是否存在
        check = local_db.run(
            "SELECT 1 FROM information_schema.tables "
            "WHERE table_schema = DATABASE() AND table_name = 'sensitive_meta' LIMIT 1"
        )
        if not check or "1" not in str(check):
            return "本地数据库未找到 sensitive_meta 表。"

        conditions = ["1=1"]
        if host:
            conditions.append(f"host = '{_escape_sql(host)}'")
        if port:
            conditions.append(f"port = '{_escape_sql(port)}'")
        if database_name:
            conditions.append(f"database_name = '{_escape_sql(database_name)}'")
        if table_name:
            conditions.append(f"table_name = '{_escape_sql(table_name)}'")
        if rule_type:
            conditions.append(f"(rule_type LIKE '%{_escape_sql(rule_type)}%' OR rule_name LIKE '%{_escape_sql(rule_type)}%')")
        if status is not None:
            conditions.append(f"status = {int(status)}")

        where_clause = " AND ".join(conditions)

        # level: 1=低敏, 2=高敏; status: 0=非敏感, -1=疑似敏感, 1=确认敏感
        queries = [
            f"SELECT COUNT(*) AS 总记录数, COUNT(DISTINCT CONCAT(IFNULL(host,''), ':', IFNULL(port,''), '.', IFNULL(database_name,''), '.', IFNULL(table_name,''))) AS 涉及库表数 "
            f"FROM sensitive_meta WHERE {where_clause}",
            f"SELECT database_name AS 数据库, table_name AS 表名, COUNT(*) AS 敏感字段数 "
            f"FROM sensitive_meta WHERE {where_clause} "
            "GROUP BY database_name, table_name ORDER BY 敏感字段数 DESC LIMIT 50",
            f"SELECT rule_type AS 规则类型, rule_name AS 规则名, COUNT(*) AS 字段数 "
            f"FROM sensitive_meta WHERE {where_clause} "
            "GROUP BY rule_type, rule_name ORDER BY 字段数 DESC LIMIT 30",
            f"SELECT host AS 主机, port AS 端口, database_name AS 数据库, table_name AS 表名, "
            f"column_name AS 字段名, rule_type AS 规则类型, rule_name AS 规则名, "
            f"CASE level WHEN 1 THEN '低敏' WHEN 2 THEN '高敏' ELSE '-' END AS 级别, "
            f"CASE status WHEN 1 THEN '确认敏感' WHEN -1 THEN '疑似敏感' WHEN 0 THEN '非敏感' ELSE '-' END AS 状态 "
            f"FROM sensitive_meta WHERE {where_clause} "
            "ORDER BY host, port, database_name, table_name, column_name LIMIT 100",
        ]

        parts = []
        for sql in queries:
            try:
                r = local_db.run(sql)
                if r:
                    parts.append(str(r).strip())
            except Exception as e:
                parts.append(f"查询失败: {e}")

        return "\n\n".join(parts) if parts else "暂无敏感字段记录"
    except Exception as e:
        return f"查询敏感元数据失败: {e}"
