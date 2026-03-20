"""
Agent 模块 - LangChain SQL Agent 封装
"""
from typing import Any, AsyncGenerator

from langchain_community.agent_toolkits import create_sql_agent

from database import (
    get_db,
    reset_request_db,
    reset_request_datasource,
    set_request_db,
    set_request_datasource,
)
from model.llm_sanitizer import get_sanitized_llm
from prompts import SYSTEM_PROMPT_DBA
from tools import (
    get_mysql_connection_session_analysis,
    get_mysql_active_sessions,
    get_mysql_waiting_sessions,
    get_mysql_capacity,
    get_mysql_desc_table,
    get_mysql_explain,
    get_mysql_locks,
    get_mysql_metrics_analysis,
    get_mysql_metrics_schema,
    get_mysql_processlist,
    get_mysql_replication_status,
    get_mysql_sensitive_meta,
    get_mysql_sensitive_rule,
    get_mysql_show_create_table,
    get_mysql_show_index,
    get_mysql_status,
    get_mysql_table_row_count,
    get_mysql_transactions,
    get_mysql_users,
    get_mysql_variable,
    get_mysql_version,
)


_agent = None


def _create_agent(db):
    """创建使用指定 db 的 SQL Agent"""
    llm = get_sanitized_llm()
    return create_sql_agent(
        llm=llm,
        db=db,
        agent_type="tool-calling",
        verbose=True,
        prefix=SYSTEM_PROMPT_DBA,
        extra_tools=[
            get_mysql_version,
            get_mysql_connection_session_analysis,
            get_mysql_active_sessions,
            get_mysql_waiting_sessions,
            get_mysql_users,
            get_mysql_replication_status,
            get_mysql_processlist,
            get_mysql_locks,
            get_mysql_transactions,
            get_mysql_variable,
            get_mysql_show_create_table,
            get_mysql_desc_table,
            get_mysql_explain,
            get_mysql_show_index,
            get_mysql_table_row_count,
            get_mysql_status,
            get_mysql_capacity,
            get_mysql_metrics_analysis,
            get_mysql_metrics_schema,
            get_mysql_sensitive_meta,
            get_mysql_sensitive_rule,
        ],
        max_iterations=20,
        agent_executor_kwargs={
            "return_intermediate_steps": True,
            "handle_parsing_errors": "模型输出格式有误，请直接调用工具并传入完整参数。get_mysql_desc_table 需 table_name；get_mysql_explain 需 sql；sql_db_query 需 query（如 SELECT * FROM datasource LIMIT 50）。不要先输出计划性文字。",
        },
    )


def get_agent(datasource: dict[str, Any] | None = None):
    """
    获取 SQL Agent 执行器。
    - 无 datasource 时返回默认单例。
    - 有 datasource 时创建使用该数据源的 Agent（不缓存）。
    """
    global _agent
    if datasource:
        db = get_db(datasource)
        return _create_agent(db)
    if _agent is None:
        _agent = _create_agent(get_db())
    return _agent


def _messages_to_input(messages: list[dict]) -> str:
    """将聊天消息转为 agent 输入"""
    parts = []
    for m in messages:
        role = m.get("role", "user")
        content = m.get("content", "")
        if role == "system":
            continue  # 系统提示已在 agent 中
        if role == "user":
            parts.append(f"用户: {content}")
        elif role == "assistant":
            parts.append(f"助手: {content}")
    return "\n\n".join(parts) if parts else ""


def run_agent(messages: list[dict], datasource: dict[str, Any] | None = None) -> str:
    """同步执行 agent，返回最终回复。datasource 可选，指定则连接到该数据源。"""
    agent = get_agent(datasource)
    input_text = _messages_to_input(messages)
    if not input_text.strip():
        return "请输入您的问题。"
    if datasource:
        db = get_db(datasource)
        token_db = set_request_db(db)
        token_ds = set_request_datasource(datasource)
        try:
            result = agent.invoke({"input": input_text})
            return result.get("output", "")
        finally:
            reset_request_db(token_db)
            reset_request_datasource(token_ds)
    result = agent.invoke({"input": input_text})
    return result.get("output", "")


# 工具名到中文描述的映射，用于分析过程进度展示
_TOOL_NAME_MAP = {
    "get_mysql_version": "数据库版本",
    "get_mysql_status": "运行状态",
    "get_mysql_processlist": "进程列表",
    "get_mysql_connection_session_analysis": "连接会话分析",
    "get_mysql_active_sessions": "活动会话",
    "get_mysql_waiting_sessions": "等待会话",
    "get_mysql_capacity": "容量分析",
    "get_mysql_explain": "执行计划分析",
    "get_mysql_desc_table": "表结构分析",
    "get_mysql_metrics_analysis": "数据库监控分析",
    "get_mysql_metrics_schema": "mysql_metrics 表结构",
    "get_mysql_show_create_table": "建表语句分析",
    "get_mysql_table_row_count": "数据量统计",
    "get_mysql_show_index": "索引分析",
    "get_mysql_sensitive_meta": "敏感字段查询",
    "get_mysql_sensitive_rule": "敏感规则查询",
    "sql_db_list_tables": "表列表查询",
    "sql_db_schema": "表结构查询",
    "sql_db_query": "SQL 查询",
    "sql_db_query_checker": "SQL 校验",
}


def _tool_display_name(name: str) -> str:
    return _TOOL_NAME_MAP.get(name, name)


async def stream_agent(
    messages: list[dict],
    datasource: dict[str, Any] | None = None,
    *,
    yield_progress: bool = False,
) -> AsyncGenerator[str | dict, None]:
    """
    流式执行 agent，逐 chunk 返回。
    yield_progress=True 时，会 yield 进度信息 {"type": "progress", "content": "..."}。
    """
    agent = get_agent(datasource)
    input_text = _messages_to_input(messages)
    if not input_text.strip():
        yield "请输入您的问题。"
        return

    token_db = None
    token_ds = None
    if datasource:
        db = get_db(datasource)
        token_db = set_request_db(db)
        token_ds = set_request_datasource(datasource)

    streamed_content = ""
    try:
        async for event in agent.astream_events({"input": input_text}, version="v2"):
            kind = event.get("event")
            name = event.get("name", "")

            if yield_progress and kind == "on_tool_start":
                desc = _tool_display_name(name)
                yield {"type": "progress", "content": f"▶ 开始{desc}…"}
            elif yield_progress and kind == "on_tool_end":
                desc = _tool_display_name(name)
                yield {"type": "progress", "content": f"✓ {desc}完成"}
            elif kind == "on_chat_model_stream":
                data = event.get("data", {})
                chunk = data.get("chunk")
                if chunk and hasattr(chunk, "content") and chunk.content:
                    text = chunk.content if isinstance(chunk.content, str) else str(chunk.content)
                    streamed_content += text
                    if yield_progress:
                        yield {"type": "content", "content": text}
                    else:
                        yield text
            elif kind == "on_chain_end":
                # 兜底：若流式未返回最终分析，从 chain 输出补发（SQL 性能分析等场景必须输出最终结论）
                data = event.get("data", {})
                output = data.get("output")
                # AgentExecutor 的 output 为 {"output": str, "intermediate_steps": [...]}
                if output and isinstance(output, dict) and "output" in output:
                    final = output.get("output", "")
                    if final and isinstance(final, str) and final.strip():
                        # 流式内容不足或最终分析未完整包含时补发（避免遗漏综合分析与优化建议）
                        need_fallback = (
                            len(streamed_content) < 100
                            or final.strip() not in streamed_content
                            or len(final.strip()) > len(streamed_content) + 50
                        )
                        if need_fallback:
                            if yield_progress:
                                yield {"type": "content", "content": final}
                            else:
                                yield final
    finally:
        if token_db is not None:
            reset_request_db(token_db)
        if token_ds is not None:
            reset_request_datasource(token_ds)
