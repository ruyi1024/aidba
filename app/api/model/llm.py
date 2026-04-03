"""
模型模块 - OpenAI 兼容格式 LLM 封装。
仅使用数据库中的模型配置；场景（工作台 / SQL 性能分析）默认模型在「配置 → 模型」中保存。
"""
from __future__ import annotations

from typing import Literal

from langchain_openai import ChatOpenAI

from config import settings

LlmKind = Literal["workbench", "sql_performance"]

_ERR_WORKBENCH = '请先在「配置 → 模型」中保存「场景默认模型」并选择「AI 工作台」使用的模型。'
_ERR_SQL_PERF = '请先在「配置 → 模型」中保存「场景默认模型」并选择「AI SQL 性能分析」使用的模型。'


def _kwargs_for_chat_openai(
    base_url: str,
    api_key: str,
    model: str,
) -> dict:
    return dict(
        base_url=base_url.rstrip("/"),
        api_key=api_key or "dummy",
        model=model,
        temperature=settings.llm_temperature,
        max_tokens=settings.llm_max_tokens or None,
        max_retries=2,
        streaming=True,
        request_timeout=settings.llm_timeout,
        **({"openai_proxy": settings.llm_proxy} if settings.llm_proxy else {}),
    )


def _chat_openai_from_db_row(api_base: str, api_key: str, model_name: str) -> ChatOpenAI:
    return ChatOpenAI(**_kwargs_for_chat_openai(api_base, api_key, model_name))


def get_llm(kind: LlmKind = "workbench") -> ChatOpenAI:
    """
    获取 LLM 实例。
    kind=workbench：AI 工作台（Agent、NL2SQL 等）
    kind=sql_performance：AI SQL 性能分析流式接口
    """
    from llm_config import get_enabled_llm_row, resolve_effective_model_id

    mid = resolve_effective_model_id("sql_performance" if kind == "sql_performance" else "workbench")
    if mid is None:
        raise ValueError(_ERR_SQL_PERF if kind == "sql_performance" else _ERR_WORKBENCH)
    row = get_enabled_llm_row(mid)
    if not row:
        raise ValueError(_ERR_SQL_PERF if kind == "sql_performance" else _ERR_WORKBENCH)
    return _chat_openai_from_db_row(row["api_base"], row["api_key"], row["model_name"])
