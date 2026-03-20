"""
SQL 性能分析确定性流水线：表结构/索引、information_schema 体量与预估行数、EXPLAIN，
再交给 LLM 只做综合结论（避免 Agent 跳过 EXPLAIN）。
"""
from __future__ import annotations

import re

from langchain_community.utilities.sql_database import SQLDatabase

# 禁止在非注释区域出现的词（只读 SELECT 分析）
_FORBIDDEN_SQL = frozenset(
    "INSERT UPDATE DELETE DROP TRUNCATE ALTER CREATE REPLACE MERGE CALL EXEC EXECUTE "
    "GRANT REVOKE".split()
)


def assert_safe_analysis_sql(sql: str) -> str:
    """校验仅允许单条只读查询用于 EXPLAIN。"""
    s = (sql or "").strip()
    if not s:
        raise ValueError("SQL 不能为空")
    # 去掉块注释后检查多语句（允许仅末尾一个分号）
    no_block = re.sub(r"/\*[\s\S]*?\*/", " ", s)
    core = no_block.strip().rstrip(";").strip()
    if ";" in core:
        raise ValueError("仅支持单条 SELECT 语句，请勿包含多条 SQL")
    s_no_comment = re.sub(r"--.*?$", "", no_block, flags=re.M).strip()
    up = s_no_comment.upper()
    if not (up.startswith("SELECT") or up.startswith("WITH") or up.startswith("(SELECT")):
        raise ValueError("仅支持 SELECT（含 WITH 子查询）类语句")
    for w in _FORBIDDEN_SQL:
        if re.search(rf"\b{w}\b", up):
            raise ValueError(f"仅允许只读查询分析，检测到禁止关键字: {w}")
    return s.rstrip().rstrip(";")


def _escape_id(name: str) -> str:
    return (name or "").replace("`", "``").replace("\\", "\\\\")


def _parse_one_table_ref(token: str, default_schema: str) -> tuple[str, str] | None:
    """解析单个表引用 token（已去掉别名），返回 (schema, table)。"""
    ds = (default_schema or "").strip().strip("`")
    t = (token or "").strip()
    if not t or t.upper().startswith("(SELECT"):
        return None
    m = re.match(
        r"^(?:`([^`]+)`\.)?`([^`]+)`$|^([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)$|^`([^`]+)`$|^([a-zA-Z0-9_]+)$",
        t,
        re.I,
    )
    if not m:
        return None
    if m.group(1) and m.group(2):
        return m.group(1).strip("`"), m.group(2).strip("`")
    if m.group(3) and m.group(4):
        return m.group(3), m.group(4)
    if m.group(5):
        return ds, m.group(5)
    if m.group(6):
        return ds, m.group(6)
    return None


def extract_table_refs(sql: str, default_schema: str) -> list[tuple[str, str]]:
    """
    从 SQL 中提取 (库名, 表名)。库名缺省为 default_schema。
    覆盖 FROM/JOIN；以及不含 JOIN 的 FROM a, b, c。
    """
    sql_u = re.sub(r"/\*[\s\S]*?\*/|--.*?$", "", sql, flags=re.MULTILINE)
    seen: list[tuple[str, str]] = []
    ds = (default_schema or "").strip()

    def add(schema: str, table: str) -> None:
        sch = (schema or ds).strip().strip("`")
        tbl = (table or "").strip().strip("`")
        if not tbl or tbl.upper() == "SELECT":
            return
        pair = (sch, tbl)
        if pair not in seen:
            seen.append(pair)

    # FROM/JOIN: db.t / `db`.`t` / t
    pat = re.compile(
        r"\b(?:FROM|(?:LEFT|RIGHT|INNER|CROSS|STRAIGHT_)?JOIN)\s+"
        r"(?:`([^`]+)`\.`([^`]+)`|([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)|`([^`]+)`|([a-zA-Z0-9_]+))",
        re.I,
    )
    for m in pat.finditer(sql_u):
        if m.group(1) and m.group(2):
            add(m.group(1), m.group(2))
        elif m.group(3) and m.group(4):
            add(m.group(3), m.group(4))
        elif m.group(5):
            add(ds, m.group(5))
        elif m.group(6):
            add(ds, m.group(6))

    # FROM a, b（无 JOIN，仅逗号分隔）
    if " JOIN " not in sql_u.upper():
        from_where = re.search(r"\bFROM\s+(.+?)\bWHERE\b", sql_u, re.I | re.DOTALL)
        from_end = re.search(
            r"\bFROM\s+(.+?)(?=\s+(?:GROUP|ORDER|LIMIT|HAVING)\b|\s*$)",
            sql_u,
            re.I | re.DOTALL,
        )
        chunk = None
        if from_where:
            chunk = from_where.group(1).strip()
        elif from_end:
            chunk = from_end.group(1).strip()
        if chunk and not re.match(r"^\(\s*SELECT", chunk, re.I):
            for part in chunk.split(","):
                part = part.strip()
                if not part:
                    continue
                first = re.split(r"\s+", part, maxsplit=1)[0].strip()
                ref = _parse_one_table_ref(first, ds)
                if ref:
                    add(ref[0], ref[1])
    return seen


def _run(db: SQLDatabase, stmt: str) -> str:
    try:
        r = db.run(stmt)
        return (str(r) if r is not None else "").strip() or "(无返回)"
    except Exception as e:
        return f"执行失败: {e}"


def _facts_section_labels(locale: str) -> dict[str, str]:
    if (locale or "en").lower().startswith("zh"):
        return {
            "table_desc": "### 表 `{sch}`.`{tbl}` — 结构 (DESCRIBE)\n",
            "table_idx": "### 表 `{sch}`.`{tbl}` — 索引 (SHOW INDEX)\n",
            "isc": "## information_schema 表统计（TABLE_ROWS 为估计值；大小单位为 MB）\n",
            "explain": "## EXPLAIN 结果\n",
        }
    return {
        "table_desc": "### Table `{sch}`.`{tbl}` — structure (DESCRIBE)\n",
        "table_idx": "### Table `{sch}`.`{tbl}` — indexes (SHOW INDEX)\n",
        "isc": "## information_schema stats (TABLE_ROWS estimated; sizes in MB)\n",
        "explain": "## EXPLAIN\n",
    }


def _progress_msgs(locale: str) -> dict[str, str]:
    lo = (locale or "en").lower()
    if lo.startswith("zh"):
        return {
            "no_tables": "▶ 未从 SQL 中解析到表名，将跳过表结构/索引/information_schema（仍执行 EXPLAIN）",
            "no_tables_heading": "## 涉及表\n（未能自动解析表名，请结合 SQL 人工关注）",
            "parsed": "▶ 已解析表: {tables}",
            "desc_idx_done": "✓ 已获取 {sch}.{tbl} 表结构与索引",
            "isc_done": "✓ 已从 information_schema 读取预估行数与表大小",
            "explain_done": "✓ 已执行 EXPLAIN",
        }
    return {
        "no_tables": "▶ No table names parsed from SQL; skipping table stats / indexes / information_schema (EXPLAIN still runs)",
        "no_tables_heading": "## Tables involved\n(Could not auto-parse table names; review the SQL manually.)",
        "parsed": "▶ Parsed tables: {tables}",
        "desc_idx_done": "✓ Loaded schema and indexes for {sch}.{tbl}",
        "isc_done": "✓ Loaded row estimates and sizes from information_schema",
        "explain_done": "✓ EXPLAIN completed",
    }


def collect_sql_performance_facts(
    db: SQLDatabase,
    schema: str,
    sql: str,
    *,
    locale: str = "en",
) -> tuple[str, list[str]]:
    """
    收集事实材料（供 LLM），并返回进度文案列表。
    """
    sql_ok = assert_safe_analysis_sql(sql)
    progress: list[str] = []
    parts: list[str] = []
    msg = _progress_msgs(locale)
    sec = _facts_section_labels(locale)
    refs = extract_table_refs(sql_ok, schema)
    if not refs:
        progress.append(msg["no_tables"])
        parts.append(msg["no_tables_heading"])
    else:
        progress.append(msg["parsed"].format(tables=", ".join(f"{s}.{t}" for s, t in refs)))

    # 1. 表结构 + 索引
    for sch, tbl in refs:
        te, se = _escape_id(tbl), _escape_id(sch)
        full = f"`{se}`.`{te}`" if se else f"`{te}`"
        desc = _run(db, f"DESCRIBE {full}")
        idx = _run(db, f"SHOW INDEX FROM {full}")
        parts.append(sec["table_desc"].format(sch=sch, tbl=tbl) + desc)
        parts.append(sec["table_idx"].format(sch=sch, tbl=tbl) + idx)
        progress.append(msg["desc_idx_done"].format(sch=sch, tbl=tbl))

    # 2. information_schema 体量与预估行数
    if refs:
        conds: list[str] = []
        for sch, tbl in refs:
            conds.append(
                f"(TABLE_SCHEMA = '{_escape_id(sch).replace(chr(39), chr(39)+chr(39))}' "
                f"AND TABLE_NAME = '{_escape_id(tbl).replace(chr(39), chr(39)+chr(39))}')"
            )
        where = " OR ".join(conds)
        isc_q = f"""
SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE, TABLE_ROWS,
       ROUND(DATA_LENGTH/1024/1024, 3) AS DATA_MB,
       ROUND(INDEX_LENGTH/1024/1024, 3) AS INDEX_MB,
       ROUND((DATA_LENGTH + INDEX_LENGTH)/1024/1024, 3) AS TOTAL_MB,
       ROUND(DATA_FREE/1024/1024, 3) AS FREE_MB
FROM information_schema.TABLES
WHERE ({where}) AND TABLE_TYPE = 'BASE TABLE'
""".strip()
        isc = _run(db, isc_q)
        parts.append(sec["isc"] + isc)
        progress.append(msg["isc_done"])

    # 3. EXPLAIN
    explain_sql = sql_ok if sql_ok.upper().startswith("EXPLAIN") else f"EXPLAIN {sql_ok}"
    explain = _run(db, explain_sql)
    parts.append(sec["explain"] + explain)
    progress.append(msg["explain_done"])

    bundle = "\n\n".join(parts)
    return bundle, progress


SYNTH_SYSTEM_PROMPT_ZH = """你是一名 MySQL SQL 性能顾问。根据用户提供的「原始 SQL」和下方「采集到的客观数据」写一份简洁的分析报告，**全文使用中文**。

报告须包含：
1. **执行计划解读**（type、key、rows、Extra 等含义，是否全表扫描、是否可用索引）
2. **体量与基数**：结合 information_schema 的 TABLE_ROWS、表大小，判断扫描成本是否可接受
3. **索引与表结构**：缺口索引、最左前缀、覆盖索引机会等
4. **优化建议**：可落地的改写或索引建议（禁止建议 INSERT/UPDATE/DELETE/DROP 等写操作）
5. **主要问题摘要**：条目式列出 2～5 条

评分规则（务必客观）：
- 10 分：计划优秀（如 range/ref/const + 合理行数 + 索引利用充分）
- 5 分：可用但有明显风险（如较大行数估算、依赖 filesort/temporary）
- 0～3 分：严重问题（如全表扫描大表、type=ALL 且 rows 很大等）

**必须在回复末尾严格另起两行**，使用下面格式（不要改标签名，分数为 0～10 的整数；问题用分号分隔，无大问题则 ISSUES 值为「无」）：
<!--AIDBA_SQL_SCORE:7-->
<!--AIDBA_SQL_ISSUES:问题摘要1;问题摘要2-->

除上述两行外，可使用 Markdown 标题与表格，但不要重复输出这两行的说明文字。"""

SYNTH_SYSTEM_PROMPT_EN = """You are a MySQL SQL performance advisor. Using the user's SQL and the collected facts below, write a concise report **entirely in English**.

The report must include:
1. **Execution plan** (meaning of type, key, rows, Extra; full scans; index usage)
2. **Volume & cardinality**: using TABLE_ROWS and table sizes from information_schema, assess scan cost
3. **Indexes & schema**: missing indexes, left-prefix rules, covering-index opportunities
4. **Recommendations**: actionable rewrites or index suggestions (do NOT suggest INSERT/UPDATE/DELETE/DROP)
5. **Main issues**: 2–5 bullet-style summaries

Scoring (be objective):
- 10: excellent plan (e.g. range/ref/const, reasonable rows, good index use)
- 5: usable but risky (large row estimates, filesort/temporary)
- 0–3: severe (e.g. ALL on a large table with huge rows)

**You MUST end with exactly two extra lines** in this format (do not change tag names; score 0–10 integer; issues separated by semicolons; use **none** if there are no major issues):
<!--AIDBA_SQL_SCORE:7-->
<!--AIDBA_SQL_ISSUES:index missing on filter column; large rows examined-->

Aside from these two lines, use Markdown headings/tables; do not repeat instructions for these lines."""

# 默认导出英文（兼容旧 import 名）；main 应使用 build_synthesis_system_prompt
SYNTH_SYSTEM_PROMPT = SYNTH_SYSTEM_PROMPT_EN


def build_synthesis_system_prompt(locale: str) -> str:
    lo = (locale or "en").lower()
    if lo.startswith("zh"):
        return SYNTH_SYSTEM_PROMPT_ZH
    return SYNTH_SYSTEM_PROMPT_EN


def _issues_raw_is_empty(raw: str) -> bool:
    r = (raw or "").strip().lower()
    return r in ("", "无", "none", "n/a", "na", "-", "—", "nil", "null")


def parse_synthesis_footer(text: str) -> tuple[int | None, list[str]]:
    """从 LLM 输出解析分数与问题列表。"""
    score: int | None = None
    m = re.search(r"<!--AIDBA_SQL_SCORE:\s*(\d+)\s*-->", text)
    if m:
        try:
            v = int(m.group(1))
            score = max(0, min(10, v))
        except ValueError:
            pass
    issues: list[str] = []
    m2 = re.search(r"<!--AIDBA_SQL_ISSUES:\s*([\s\S]*?)-->", text)
    if m2:
        raw = (m2.group(1) or "").strip()
        if raw and not _issues_raw_is_empty(raw):
            issues = [x.strip() for x in re.split(r"[;；]", raw) if x.strip()]
    return score, issues


def strip_synthesis_machine_tags(text: str) -> str:
    """展示用：隐藏解析用 HTML 注释行。"""
    return re.sub(r"\n?<!--AIDBA_SQL_(?:SCORE|ISSUES):[\s\S]*?-->", "", text).strip()
