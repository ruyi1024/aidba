"""
模型模块 - OpenAI 兼容格式 LLM 封装
支持自定义 base_url、api_key、model，可接入任意 OpenAI 兼容 API
"""
from langchain_openai import ChatOpenAI

from config import settings

_llm: ChatOpenAI | None = None


def get_llm() -> ChatOpenAI:
    """获取 LLM 实例（单例），使用 OpenAI 兼容格式"""
    global _llm
    if _llm is None:
        if not settings.llm_api_key:
            raise ValueError(
                "LLM_API_KEY 未配置，请在 .env 中设置 LLM_API_URL、LLM_API_KEY、LLM_MODEL"
            )
        kwargs = dict(
            base_url=settings.llm_api_url.rstrip("/"),
            api_key=settings.llm_api_key,
            model=settings.llm_model,
            temperature=settings.llm_temperature,
            max_tokens=settings.llm_max_tokens or None,
            max_retries=2,
            streaming=True,
            request_timeout=settings.llm_timeout,
        )
        if settings.llm_proxy:
            kwargs["openai_proxy"] = settings.llm_proxy
        _llm = ChatOpenAI(**kwargs)
    return _llm
