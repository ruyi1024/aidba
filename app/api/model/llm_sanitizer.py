"""
LLM 包装器 - 过滤/修复 DeepSeek 等模型返回的空名称 tool_call
当模型输出 tool_call 时 name 为空或无效，根据 args 推断正确工具名或直接过滤
当 table_name 等必填参数缺失时，尝试从消息内容中提取
"""
import re
from typing import Any

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from langchain_core.runnables import RunnableLambda

# 已知有效工具名（与 agent executor 中一致）
_VALID_TOOL_NAMES = frozenset({
    "sql_db_query",
    "sql_db_schema",
    "sql_db_list_tables",
    "sql_db_query_checker",
    "get_mysql_version",
    "get_mysql_connection_session_analysis",
    "get_mysql_active_sessions",
    "get_mysql_waiting_sessions",
    "get_mysql_users",
    "get_mysql_replication_status",
    "get_mysql_processlist",
    "get_mysql_locks",
    "get_mysql_transactions",
    "get_mysql_variable",
    "get_mysql_show_create_table",
    "get_mysql_desc_table",
    "get_mysql_explain",
    "get_mysql_show_index",
    "get_mysql_table_row_count",
    "get_mysql_status",
    "get_mysql_capacity",
    "get_mysql_metrics_analysis",
    "get_mysql_metrics_schema",
    "get_mysql_sensitive_meta",
    "get_mysql_sensitive_rule",
})

# 根据 args 推断工具名（当 name 为空时）
_ARGS_TO_TOOL: dict[str, str] = {
    "table_names": "sql_db_schema",  # sql_db_schema(table_names="a,b")
    "table_name": "get_mysql_desc_table",  # get_mysql_desc_table(table_name="x")
    "query": "sql_db_query",
    "sql": "get_mysql_explain",  # 有 sql 且为性能分析场景时多为 explain
}

# 需要 table_name 的工具
_TABLE_NAME_TOOLS = frozenset({
    "get_mysql_desc_table",
    "get_mysql_show_create_table",
    "get_mysql_show_index",
    "get_mysql_table_row_count",
})

# 需要 table_names 的工具（LangChain 内置，易被误用且参数易缺失）
_TABLE_NAMES_TOOLS = frozenset({"sql_db_schema"})

# 需要 sql 的工具
_SQL_TOOLS = frozenset({"get_mysql_explain"})

# 需要 query 的工具（sql_db_query）
_QUERY_TOOLS = frozenset({"sql_db_query"})

# 禁止作为表名的词（格式/语法关键词等）
_TABLE_NAME_BLOCKLIST = frozenset({
    "markdown", "sql", "select", "from", "where", "insert", "update", "delete",
    "table", "count", "result", "data", "content", "output", "input", "query",
    "schema", "index", "explain", "desc", "show", "create", "drop", "alter",
    "user", "admin", "null", "true", "false", "info", "log", "error",
})


def _extract_table_name_from_text(text: str) -> str | None:
    """从文本中提取可能的表名。支持：xxx表、table xxx、datasource 等"""
    if not text or not isinstance(text, str):
        return None
    text = text.strip()

    def _valid(name: str) -> str | None:
        n = (name or "").strip().lower()
        if not n or n in _TABLE_NAME_BLOCKLIST:
            return None
        return name

    # 中文：xxx表、查看 xxx 表
    m = re.search(r"(?:查看|查询|分析)?\s*[`']?([a-zA-Z0-9_]+)[`']?\s*表", text)
    if m:
        r = _valid(m.group(1))
        if r:
            return r
    # 英文：table xxx（排除 table 本身）
    m = re.search(r"\btable\s+[`']?([a-zA-Z0-9_]+)[`']?", text, re.I)
    if m:
        r = _valid(m.group(1))
        if r:
            return r
    # 常见表名（单词形式，含 datasource）
    m = re.search(r"\b(datasource|users?|orders?|products?|customers?|sql_performance_record)\b", text, re.I)
    if m:
        return m.group(1).lower()
    # 通用：snake_case 或 单词（排除 blocklist）
    m = re.search(r"[`']?([a-zA-Z][a-zA-Z0-9_]*)[`']?", text)
    if m:
        r = _valid(m.group(1))
        if r:
            return r
    return None


def _extract_query_from_context(text: str) -> str | None:
    """从上下文推断 sql_db_query 的 query 参数。如「查询 datasource 表」-> SELECT * FROM datasource LIMIT 50"""
    table = _extract_table_name_from_text(text)
    if table:
        return f"SELECT * FROM `{table}` LIMIT 50"
    return None


def _looks_like_non_sql_line(s: str) -> bool:
    """识别明显非 SQL 的行（模型常把系统规则/Markdown 说明拼进 sql 参数）"""
    s = (s or "").strip()
    if not s:
        return False
    # Markdown 标题、粗体、任务列表（非 SQL 注释 --）
    if s.startswith("**") or re.match(r"^#{1,6}\s+", s):
        return True
    if s.startswith("【") or s.startswith("（") or s.startswith("·"):
        return True
    # 无序列表（排除以 SQL 关键字开头的行）
    if re.match(r"^[-*]\s+", s) and not re.search(
        r"\b(SELECT|INSERT|UPDATE|DELETE|WITH|EXPLAIN)\b", s, re.I
    ):
        return True
    # 中文说明行：含多个汉字且不像 SQL 子句
    cjk_count = len(re.findall(r"[\u4e00-\u9fff]", s))
    if cjk_count >= 3 and not re.search(
        r"\b(SELECT|FROM|WHERE|JOIN|ON|GROUP|ORDER|HAVING|LIMIT|AND|OR|AS|"
        r"INNER|LEFT|RIGHT|BY|UNION|CASE|WHEN|THEN|ELSE|END|BETWEEN|LIKE|IN)\b",
        s,
        re.I,
    ):
        return True
    return False


def _strip_instruction_lines_from_sql_candidate(text: str) -> str:
    """只保留开头的连续“像 SQL”的行，丢弃后面拼入的规则/说明文本"""
    if not text or not isinstance(text, str):
        return ""
    lines = text.strip().splitlines()
    kept: list[str] = []
    for line in lines:
        s = line.strip()
        if not s:
            if kept:
                break
            continue
        if _looks_like_non_sql_line(s):
            break
        kept.append(s)
        if s.rstrip().endswith(";"):
            break
    return "\n".join(kept).strip()


def _fragment_is_select_prose_not_sql(fragment: str) -> bool:
    """
    识别「只读 SELECT 查询。若用户…」这类提示词：SELECT 后紧跟中文且整段无 FROM，
    不是可 EXPLAIN 的 SQL（避免误把系统规则当 SQL）。
    """
    frag = (fragment or "").strip()
    m = re.match(r"^\s*(?:EXPLAIN\s+)?SELECT\s+", frag, re.I)
    if not m:
        return False
    tail = frag[m.end() :]
    if not tail:
        return False
    if re.match(r"^[\s*`(]|^[\d]|^(DISTINCT|ALL)\b", tail, re.I):
        return False
    if re.search(r"\bFROM\b", frag, re.I):
        return False
    if re.match(r"^[\u4e00-\u9fff]", tail.lstrip()):
        return True
    return False


def _match_select_for_explain(text: str) -> str | None:
    """
    从已截好的候选串中提取可 EXPLAIN 的 SQL。
    - WITH …（CTE）整体作为一条语句保留，避免嵌套 SELECT/FROM 被错误截短。
    - 普通 SELECT … FROM … 用非贪婪匹配到分号/双换行/文末。
    - 禁止「SELECT + 任意字符」宽松匹配（会把中文规则拼进 EXPLAIN）。
    """
    t = (text or "").strip().rstrip(";")
    if not t:
        return None
    if _fragment_is_select_prose_not_sql(t):
        return None
    if re.match(r"^\s*WITH\b", t, re.I):
        return t if len(t) > 10 else None
    m = re.search(
        r"(\b(?:EXPLAIN\s+)?SELECT\b[\s\S]+?\bFROM\b[\s\S]+?)(?=;|\n\n|\Z)",
        t,
        re.I | re.DOTALL,
    )
    if m:
        s = m.group(1).strip().rstrip(";")
        if len(s) > 10:
            return s
    # 仅允许无 FROM 的字面量形式：SELECT 1、SELECT @@version（收窄，避免误匹配中文）
    m_lit = re.match(
        r"^\s*(?:EXPLAIN\s+)?SELECT\s+(?:\d+\b|@@\w+\b)(?:\s|$|;)",
        t,
        re.I,
    )
    if m_lit:
        one = t.split(";")[0].strip()
        if 5 < len(one) < 256:
            return one
    return None


def _extract_sql_from_text(text: str) -> str | None:
    """从文本中提取 SELECT 语句，用于 get_mysql_explain"""
    if not text or not isinstance(text, str):
        return None
    raw = text.strip()

    # 1. Markdown 代码块（SQL 性能页等为「中文说明 + ```sql … ```」，不能先 strip 全文否则会清空）
    m = re.search(r"```(?:sql)?\s*([\s\S]*?)```", raw, re.I)
    if m:
        inner = _strip_instruction_lines_from_sql_candidate(m.group(1).strip())
        if inner:
            hit = _match_select_for_explain(inner)
            if hit:
                return _normalize_sql_for_explain(hit)

    # 2. 无代码块：从首条有效的 WITH / SELECT 起截取（跳过「仅允许只读 SELECT 查询」类提示词）
    start: int | None = None
    with_m = re.search(r"\bWITH\b\s+", raw, re.I)
    if with_m:
        start = with_m.start()
    sel_positions: list[int] = []
    for sm in re.finditer(r"\b(?:EXPLAIN\s+)?SELECT\b", raw, re.I):
        chunk = raw[sm.start() :]
        if _fragment_is_select_prose_not_sql(chunk):
            continue
        sel_positions.append(sm.start())
    sel_m_start = min(sel_positions) if sel_positions else None

    if start is not None and sel_m_start is not None:
        start = min(start, sel_m_start)
    elif start is None:
        start = sel_m_start

    candidate = raw[start:] if start is not None else raw
    candidate = _strip_instruction_lines_from_sql_candidate(candidate).strip()
    if not candidate:
        return None
    hit = _match_select_for_explain(candidate)
    if hit:
        return _normalize_sql_for_explain(hit)
    return None


def _normalize_sql_for_explain(sql: str) -> str:
    """去掉 EXPLAIN 前缀，get_mysql_explain 会自动添加"""
    s = sql.strip()
    if re.match(r"^\s*EXPLAIN\s+", s, re.I):
        s = re.sub(r"^\s*EXPLAIN\s+", "", s, flags=re.I)
    return s.strip()


def _infer_tool_from_args(args: dict[str, Any]) -> str | None:
    """根据 args 推断可能的工具名"""
    if not args:
        return None
    for key, tool_name in _ARGS_TO_TOOL.items():
        if key in args and args[key]:
            return tool_name
    return None


def _sanitize_tool_calls(
    tool_calls: list,
    message_content: str = "",
    input_messages: list | None = None,
) -> list:
    """过滤并修复 tool_calls，移除空名称或无效名称的调用；缺失 table_name 时从 content 提取"""
    if not tool_calls:
        return tool_calls
    # 合并 AI 回复与最后一条用户消息，用于提取表名
    context = str(message_content or "")
    if input_messages:
        for m in reversed(input_messages):
            msg_type = getattr(m, "type", None) or (m.get("type") if isinstance(m, dict) else None)
            if msg_type in ("human", "user", "HumanMessage"):
                context += " " + str(getattr(m, "content", "") or (m.get("content", "") if isinstance(m, dict) else ""))
                break
    fixed = []
    for tc in tool_calls:
        name = getattr(tc, "name", None)
        if isinstance(tc, dict):
            name = tc.get("name", "")
        name = (name or "").strip()
        args = getattr(tc, "args", None) or (tc.get("args", {}) if isinstance(tc, dict) else {})
        if isinstance(args, str):
            import json
            try:
                args = json.loads(args) if args else {}
            except Exception:
                args = {}
        if name and name in _VALID_TOOL_NAMES:
            # 需要 table_name 时：缺失或为 blocklist 中的无效词（如 Markdown）则尝试从 context 提取
            if name in _TABLE_NAME_TOOLS:
                table_name = (args or {}).get("table_name")
                need_fix = not table_name or (isinstance(table_name, str) and table_name.strip().lower() in _TABLE_NAME_BLOCKLIST)
                if need_fix:
                    inferred = _extract_table_name_from_text(context)
                    if inferred:
                        args = dict(args or {})
                        args["table_name"] = inferred
                        from langchain_core.messages.tool import tool_call as create_tool_call
                        tc = create_tool_call(
                            name=name,
                            args=args,
                            id=getattr(tc, "id", None) or (tc.get("id", "") if isinstance(tc, dict) else ""),
                        )
            # sql_db_schema 需要 table_names，缺失时改为 get_mysql_desc_table（表结构查询等效）
            elif name in _TABLE_NAMES_TOOLS:
                table_names = (args or {}).get("table_names")
                if not table_names or (isinstance(table_names, str) and not table_names.strip()):
                    inferred = _extract_table_name_from_text(context)
                    if inferred:
                        from langchain_core.messages.tool import tool_call as create_tool_call
                        tc = create_tool_call(
                            name="get_mysql_desc_table",
                            args={"table_name": inferred},
                            id=getattr(tc, "id", None) or (tc.get("id", "") if isinstance(tc, dict) else ""),
                        )
                    else:
                        # 无法推断表名则丢弃，避免 table_names Field required 报错
                        continue
            # get_mysql_explain 需要 sql；即使模型已传 sql，也可能拼入系统提示，需再提取
            elif name in _SQL_TOOLS:
                sql_val = (args or {}).get("sql")
                inferred = None
                if isinstance(sql_val, str) and sql_val.strip():
                    inferred = _extract_sql_from_text(sql_val)
                if not inferred:
                    inferred = _extract_sql_from_text(context)
                if inferred:
                    args = dict(args or {})
                    args["sql"] = inferred
                    from langchain_core.messages.tool import tool_call as create_tool_call
                    tc = create_tool_call(
                        name=name,
                        args=args,
                        id=getattr(tc, "id", None) or (tc.get("id", "") if isinstance(tc, dict) else ""),
                    )
                else:
                    # 无法提取 SQL 则丢弃，避免 sql Field required 或脏 SQL 报错
                    continue
            # sql_db_query 需要 query，缺失时从 context 推断（如「查询 datasource 表」）
            elif name in _QUERY_TOOLS:
                query_val = (args or {}).get("query")
                if not query_val or (isinstance(query_val, str) and not query_val.strip()):
                    inferred = _extract_query_from_context(context)
                    if inferred:
                        args = dict(args or {})
                        args["query"] = inferred
                        from langchain_core.messages.tool import tool_call as create_tool_call
                        tc = create_tool_call(
                            name=name,
                            args=args,
                            id=getattr(tc, "id", None) or (tc.get("id", "") if isinstance(tc, dict) else ""),
                        )
                    else:
                        continue
            fixed.append(tc)
        elif not name and args:
            inferred = _infer_tool_from_args(args)
            if inferred:
                # sql_db_schema 需要 table_names 为逗号分隔字符串
                fixed_args = dict(args)
                if inferred == "sql_db_schema" and "table_names" in fixed_args:
                    val = fixed_args["table_names"]
                    if isinstance(val, list):
                        fixed_args["table_names"] = ",".join(str(v) for v in val)
                from langchain_core.messages.tool import tool_call as create_tool_call
                fixed.append(
                    create_tool_call(
                        name=inferred,
                        args=fixed_args,
                        id=getattr(tc, "id", None) or (tc.get("id", "") if isinstance(tc, dict) else ""),
                    )
                )
        # 无法推断的无效 tool_call 直接丢弃
    # 去重：同一工具+同一表/sql 只保留第一次调用，避免重复查询
    seen: set[tuple[str, str]] = set()
    deduped = []
    for tc in fixed:
        name = getattr(tc, "name", None) or (tc.get("name", "") if isinstance(tc, dict) else "")
        args = getattr(tc, "args", None) or (tc.get("args", {}) if isinstance(tc, dict) else {})
        key = (args or {}).get("table_name") or (args or {}).get("sql") or ""
        if name in _TABLE_NAME_TOOLS or name == "get_mysql_explain":
            k = (name, str(key).strip().lower() if key else "")
            if k in seen:
                continue
            seen.add(k)
        deduped.append(tc)
    return deduped


class ToolCallSanitizerLLM(BaseChatModel):
    """包装 ChatModel，在返回前过滤/修复空名称或无效的 tool_call"""

    llm: BaseChatModel

    class Config:
        arbitrary_types_allowed = True

    @property
    def _llm_type(self) -> str:
        return f"tool_call_sanitizer({self.llm._llm_type})"

    def _generate(
        self,
        messages: list,
        stop: list[str] | None = None,
        run_manager: Any = None,
        **kwargs: Any,
    ) -> ChatResult:
        result = self.llm._generate(messages, stop=stop, run_manager=run_manager, **kwargs)
        for gen in result.generations:
            if isinstance(gen, ChatGeneration) and gen.message.tool_calls:
                content = getattr(gen.message, "content", "") or ""
                sanitized = _sanitize_tool_calls(gen.message.tool_calls, str(content), messages)
                if sanitized != gen.message.tool_calls:
                    gen.message = AIMessage(
                        content=gen.message.content,
                        tool_calls=sanitized,
                        additional_kwargs=gen.message.additional_kwargs,
                        response_metadata=gen.message.response_metadata,
                        id=gen.message.id,
                    )
        return result

    async def _agenerate(
        self,
        messages: list,
        stop: list[str] | None = None,
        run_manager: Any = None,
        **kwargs: Any,
    ) -> ChatResult:
        result = await self.llm._agenerate(messages, stop=stop, run_manager=run_manager, **kwargs)
        for gen in result.generations:
            if isinstance(gen, ChatGeneration) and gen.message.tool_calls:
                content = getattr(gen.message, "content", "") or ""
                sanitized = _sanitize_tool_calls(gen.message.tool_calls, str(content), messages)
                if sanitized != gen.message.tool_calls:
                    gen.message = AIMessage(
                        content=gen.message.content,
                        tool_calls=sanitized,
                        additional_kwargs=gen.message.additional_kwargs,
                        response_metadata=gen.message.response_metadata,
                        id=gen.message.id,
                    )
        return result

    def bind_tools(self, tools: list, **kwargs: Any):
        """委托给底层 LLM 的 bind_tools，并在输出时进行 tool_call 过滤"""
        inner = self.llm.bind_tools(tools, **kwargs)

        def _invoke(input: Any, config=None, **kw) -> AIMessage:
            result = inner.invoke(input, config=config, **kw)
            if isinstance(result, AIMessage) and result.tool_calls:
                content = getattr(result, "content", "") or ""
                msgs = []
                extra_context = ""
                if hasattr(input, "to_messages"):
                    msgs = input.to_messages()
                    extra_context = " ".join(
                        str(getattr(m, "content", "") or "") for m in msgs
                    )
                elif isinstance(input, dict):
                    msgs = input.get("messages", [])
                    extra_context = str(input.get("input", "")) if input.get("input") else ""
                elif isinstance(input, list):
                    msgs = input
                    extra_context = " ".join(
                        str(getattr(m, "content", "") or "") for m in msgs
                    )
                context = str(content) + " " + extra_context
                sanitized = _sanitize_tool_calls(result.tool_calls, context, msgs)
                if sanitized != result.tool_calls:
                    return AIMessage(
                        content=result.content,
                        tool_calls=sanitized,
                        additional_kwargs=result.additional_kwargs,
                        response_metadata=result.response_metadata,
                        id=result.id,
                    )
            return result

        async def _ainvoke(input: Any, config=None, **kw) -> AIMessage:
            result = await inner.ainvoke(input, config=config, **kw)
            if isinstance(result, AIMessage) and result.tool_calls:
                content = getattr(result, "content", "") or ""
                msgs = []
                extra_context = ""
                if hasattr(input, "to_messages"):
                    msgs = input.to_messages()
                    extra_context = " ".join(
                        str(getattr(m, "content", "") or "") for m in msgs
                    )
                elif isinstance(input, dict):
                    msgs = input.get("messages", [])
                    extra_context = str(input.get("input", "")) if input.get("input") else ""
                elif isinstance(input, list):
                    msgs = input
                    extra_context = " ".join(
                        str(getattr(m, "content", "") or "") for m in msgs
                    )
                context = str(content) + " " + extra_context
                sanitized = _sanitize_tool_calls(result.tool_calls, context, msgs)
                if sanitized != result.tool_calls:
                    return AIMessage(
                        content=result.content,
                        tool_calls=sanitized,
                        additional_kwargs=result.additional_kwargs,
                        response_metadata=result.response_metadata,
                        id=result.id,
                    )
            return result

        return RunnableLambda(_invoke, afunc=_ainvoke)


def get_sanitized_llm() -> BaseChatModel:
    """返回包装了 tool_call 过滤的 LLM，供 agent 使用"""
    from model import get_llm
    base = get_llm()
    return ToolCallSanitizerLLM(llm=base)
