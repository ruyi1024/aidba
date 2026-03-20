"""
根据用户文本推断回复语言（zh / en），供系统提示与流水线使用。
"""
from __future__ import annotations

import re

_CJK_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]")
_LATIN_RE = re.compile(r"[a-zA-Z]")


def infer_locale_from_text(text: str) -> str:
    """
    从单段文本推断主要自然语言：'zh' 或 'en'。
    纯 SQL / 代码（几乎无中文）视为 en。
    """
    s = (text or "").strip()
    if not s:
        return "en"
    cjk = len(_CJK_RE.findall(s))
    latin = len(_LATIN_RE.findall(s))
    if cjk == 0:
        return "en"
    # 少量拉丁字母 + 较多汉字 → 中文
    if cjk >= 2 or cjk >= max(1, int(latin * 0.25)):
        return "zh"
    return "en"


def infer_locale_from_messages(messages: list[dict]) -> str:
    """取最近一条 user 消息做语言推断。"""
    for m in reversed(messages or []):
        if m.get("role") == "user":
            return infer_locale_from_text(str(m.get("content", "")))
    return "en"


def resolve_sql_perf_locale(sql: str, requested: str | None) -> str:
    """
    SQL 性能页：优先尊重前端 locale；若 SQL 中含中文（注释等）则以推断为准。
    requested: 'en' | 'zh' | None
    """
    sql = sql or ""
    inferred = infer_locale_from_text(sql)
    if _CJK_RE.search(sql):
        return inferred
    if requested in ("en", "zh"):
        return requested
    return inferred


def agent_language_preamble(locale: str) -> str:
    """拼入 Agent 输入开头，强化与最后一次用户语言一致（prefix 为共享单例时尤为重要）。"""
    if locale == "zh":
        return (
            "【重要】本轮用户主要使用中文，请用中文撰写全部说明、分析与 Markdown 标题；"
            "SQL/代码/表列名保持原样。\n\n"
        )
    return (
        "[Important] The user is primarily using English. Write the full reply in English "
        "(headings, explanations, analysis). Keep SQL, code, and identifiers as-is.\n\n"
    )

