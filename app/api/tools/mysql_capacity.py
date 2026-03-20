"""
MySQL 容量与统计工具 - 当前数据库容量及表级分布
"""
from langchain_core.tools import tool

from database import get_db


@tool
def get_mysql_capacity() -> str:
    """
    查询当前选中数据库的容量及表级分布。
    当用户问「容量」「数据库大小」「库表容量」「容量分析」时使用。
    仅分析当前连接的数据库，返回：库总容量、表数量、各表容量分布（含数据量、索引量、总容量）。
    """
    db = get_db()
    parts = []
    try:
        # 1. 当前库总容量
        q_total = """
        SELECT TABLE_SCHEMA AS db_name,
               COUNT(*) AS table_count,
               ROUND(SUM(IFNULL(DATA_LENGTH,0))/1024/1024/1024, 2) AS data_gb,
               ROUND(SUM(IFNULL(INDEX_LENGTH,0))/1024/1024/1024, 2) AS index_gb,
               ROUND(SUM(IFNULL(DATA_LENGTH,0)+IFNULL(INDEX_LENGTH,0))/1024/1024/1024, 2) AS total_gb
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = (SELECT DATABASE())
        """
        r = db.run(q_total)
        if r:
            parts.append("【当前库总容量】\n" + str(r).strip())

        # 2. 各表容量分布（按总容量降序）
        q_tables = """
        SELECT TABLE_NAME AS table_name,
               ROUND(IFNULL(DATA_LENGTH,0)/1024/1024, 2) AS data_mb,
               ROUND(IFNULL(INDEX_LENGTH,0)/1024/1024, 2) AS index_mb,
               ROUND((IFNULL(DATA_LENGTH,0)+IFNULL(INDEX_LENGTH,0))/1024/1024, 2) AS total_mb
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = (SELECT DATABASE())
        ORDER BY (IFNULL(DATA_LENGTH,0)+IFNULL(INDEX_LENGTH,0)) DESC
        """
        r = db.run(q_tables)
        if r:
            parts.append("\n【表容量分布】\n" + str(r).strip())
    except Exception as e:
        parts.append(f"查询失败: {e}")
    return "\n".join(parts) if parts else "无法获取容量信息"
