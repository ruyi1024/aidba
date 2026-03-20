"""
配置模块 - 从环境变量加载所有配置
"""
import os
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()


def _get_env(key: str, default: str = "") -> str:
    return os.getenv(key, default) or default


@lru_cache
def get_settings() -> "Settings":
    return Settings()


class Settings:
    """应用配置"""

    # LLM（OpenAI 兼容格式）
    llm_api_url: str
    llm_api_key: str
    llm_model: str
    llm_temperature: float
    llm_max_tokens: int
    llm_proxy: str | None  # 代理，如 http://127.0.0.1:7890
    llm_timeout: float  # 请求超时秒数

    # MySQL
    mysql_uri: str
    mysql_host: str
    mysql_port: int
    mysql_user: str
    mysql_password: str
    mysql_database: str

    # API
    api_host: str
    api_port: int

    def __init__(self) -> None:
        self.llm_api_url = _get_env("LLM_API_URL", "https://api.deepseek.com/v1")
        self.llm_api_key = _get_env("LLM_API_KEY", _get_env("DEEPSEEK_API_KEY", ""))
        self.llm_model = _get_env("LLM_MODEL", _get_env("DEEPSEEK_MODEL", "deepseek-chat"))
        self.llm_temperature = float(_get_env("LLM_TEMPERATURE", _get_env("DEEPSEEK_TEMPERATURE", "0")))
        self.llm_max_tokens = int(_get_env("LLM_MAX_TOKENS", _get_env("DEEPSEEK_MAX_TOKENS", "4096")))
        self.llm_proxy = _get_env("LLM_PROXY", _get_env("OPENAI_PROXY", _get_env("HTTP_PROXY", ""))) or None
        self.llm_timeout = float(_get_env("LLM_TIMEOUT", "60"))

        # MySQL: 优先使用完整 URI
        uri = _get_env("MYSQL_URI", "")
        host = _get_env("MYSQL_HOST", "127.0.0.1")
        port = _get_env("MYSQL_PORT", "3306")
        user = _get_env("MYSQL_USER", "root")
        password = _get_env("MYSQL_PASSWORD", "password")
        database = _get_env("MYSQL_DATABASE", "ai_dba")
        if uri:
            self.mysql_uri = uri
            from urllib.parse import urlparse, unquote
            try:
                p = urlparse(uri)
                self.mysql_host = p.hostname or host
                self.mysql_port = p.port or 3306
                self.mysql_user = unquote(p.username or user) if p.username else user
                self.mysql_password = unquote(p.password or password) if p.password else password
                self.mysql_database = (p.path or "").lstrip("/") or database
            except Exception:
                self.mysql_host, self.mysql_port = host, int(port)
                self.mysql_user, self.mysql_password, self.mysql_database = user, password, database
        else:
            self.mysql_uri = f"mysql+pymysql://{user}:{password}@{host}:{port}/{database}"
            self.mysql_host, self.mysql_port = host, int(port)
            self.mysql_user, self.mysql_password, self.mysql_database = user, password, database

        self.api_host = _get_env("API_HOST", "0.0.0.0")
        self.api_port = int(_get_env("API_PORT", "8000"))


settings = get_settings()
