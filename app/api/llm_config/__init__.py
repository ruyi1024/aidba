"""
LLM 模型配置模块 - 读写 llm_model 表
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any

import pymysql

from config import settings

LLM_DEFAULTS_CONFIG_KEY = "llm_defaults"


def _get_connection():
    """获取连接 ai_dba 的 pymysql 连接"""
    return pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )


def list_llm_models() -> list[dict[str, Any]]:
    """
    获取模型列表，按 sort_order、id 升序。
    仅返回 enable=1 的记录。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, name, api_base, api_key, model_name, is_default, sort_order
                    FROM llm_model
                    WHERE enable = 1
                    ORDER BY sort_order ASC, id ASC
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        result = []
        for row in rows:
            result.append({
                "id": str(row.get("id", "")),
                "name": str(row.get("name") or ""),
                "apiBase": str(row.get("api_base") or ""),
                "apiKey": str(row.get("api_key") or ""),
                "modelName": str(row.get("model_name") or ""),
                "isDefault": False,
            })
        return result
    except Exception:
        return []


def _load_llm_defaults_raw() -> dict[str, Any]:
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT config_value FROM system_config WHERE config_key = %s LIMIT 1",
                    (LLM_DEFAULTS_CONFIG_KEY,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row or not row.get("config_value"):
            return {}
        data = json.loads(row["config_value"])
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def get_llm_defaults() -> dict[str, str | None]:
    """
    场景默认模型（system_config.llm_defaults）。
    未配置时字段为 None，调用方须引导用户在界面中保存。
    """
    raw = _load_llm_defaults_raw()
    wb = raw.get("workbenchModelId") or raw.get("workbench_model_id")
    sp = raw.get("sqlPerformanceModelId") or raw.get("sql_performance_model_id")
    def _norm(x: Any) -> str | None:
        if x is None:
            return None
        s = str(x).strip()
        return s if s else None
    return {
        "workbenchModelId": _norm(wb),
        "sqlPerformanceModelId": _norm(sp),
    }


def set_llm_defaults(workbench_model_id: str | None, sql_performance_model_id: str | None) -> dict[str, str | None]:
    """写入场景默认模型（两场景均须指定）。校验 id 对应 enable=1 的记录。"""
    wb = (workbench_model_id or "").strip()
    sp = (sql_performance_model_id or "").strip()
    if not wb:
        raise ValueError("请选择 AI 工作台的默认模型")
    if not sp:
        raise ValueError("请选择 AI SQL 性能分析的默认模型")
    try:
        wb_id = int(wb)
        sp_id = int(sp)
    except ValueError as e:
        raise ValueError("场景默认模型 ID 无效") from e
    if not get_enabled_llm_row(wb_id):
        raise ValueError("AI 工作台默认模型不存在或已禁用")
    if not get_enabled_llm_row(sp_id):
        raise ValueError("AI SQL 性能分析默认模型不存在或已禁用")
    payload: dict[str, str | None] = {
        "workbenchModelId": str(wb_id),
        "sqlPerformanceModelId": str(sp_id),
    }

    json_str = json.dumps(payload, ensure_ascii=False)
    conn = _get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id FROM system_config WHERE config_key = %s LIMIT 1",
                (LLM_DEFAULTS_CONFIG_KEY,),
            )
            row = cur.fetchone()
            if row:
                cur.execute(
                    """
                    UPDATE system_config
                    SET config_value = %s, gmt_modified = CURRENT_TIMESTAMP(3)
                    WHERE config_key = %s
                    """,
                    (json_str, LLM_DEFAULTS_CONFIG_KEY),
                )
            else:
                cur.execute(
                    "INSERT INTO system_config (config_key, config_value) VALUES (%s, %s)",
                    (LLM_DEFAULTS_CONFIG_KEY, json_str),
                )
            conn.commit()
    finally:
        conn.close()
    return get_llm_defaults()


def get_enabled_llm_row(model_id: int) -> dict[str, Any] | None:
    """读取一条启用中的模型（用于实例化 ChatOpenAI）。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, api_base, api_key, model_name
                    FROM llm_model
                    WHERE id = %s AND enable = 1
                    LIMIT 1
                    """,
                    (model_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": int(row["id"]),
            "api_base": str(row.get("api_base") or ""),
            "api_key": str(row.get("api_key") or ""),
            "model_name": str(row.get("model_name") or ""),
        }
    except Exception:
        return None


def resolve_effective_model_id(kind: str) -> int | None:
    """
    解析某场景实际使用的 llm_model.id（仅来自 system_config.llm_defaults，无其它回退）。
    kind: workbench | sql_performance
    """
    defaults = get_llm_defaults()
    raw_id: str | None
    if kind == "sql_performance":
        raw_id = defaults.get("sqlPerformanceModelId")
    else:
        raw_id = defaults.get("workbenchModelId")
    if not raw_id:
        return None
    try:
        mid = int(str(raw_id).strip())
    except ValueError:
        return None
    if get_enabled_llm_row(mid):
        return mid
    return None


def get_llm_model_api_key_by_id(model_id: int) -> str:
    """读取已保存的 API Key（更新时表单留空则用于校验与合并保存）。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT api_key FROM llm_model WHERE id = %s LIMIT 1",
                    (model_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return ""
        return str(row.get("api_key") or "")
    except Exception:
        return ""


def verify_openai_compatible_chat(
    api_base: str,
    api_key: str,
    model_name: str,
    *,
    timeout: float = 30.0,
) -> None:
    """
    调用 OpenAI 兼容的 POST {api_base}/chat/completions 做一次最小请求，校验地址、密钥与模型是否可用。
    """
    base = (api_base or "").strip().rstrip("/")
    if not base:
        raise ValueError("API 地址不能为空")
    model = (model_name or "").strip()
    if not model:
        raise ValueError("模型标识不能为空")

    url = f"{base}/chat/completions"
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "ping"}],
        "max_tokens": 1,
        "stream": False,
    }
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json; charset=utf-8")
    key = (api_key or "").strip()
    if key:
        req.add_header("Authorization", f"Bearer {key}")

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            if resp.status != 200:
                raise ValueError(f"模型接口返回 HTTP {resp.status}：{raw[:800]}")
        try:
            obj = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            obj = {}
        err = obj.get("error") if isinstance(obj, dict) else None
        if err:
            if isinstance(err, dict):
                msg = str(err.get("message") or err.get("code") or err)
            else:
                msg = str(err)
            raise ValueError(f"模型接口报错：{msg}")
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace") if e.fp else ""
        raise ValueError(
            f"模型接口校验失败（HTTP {e.code}）：{err_body[:800] or e.reason}"
        ) from e
    except urllib.error.URLError as e:
        reason = e.reason
        raise ValueError(f"无法连接模型 API：{reason}") from e


def create_llm_model(
    name: str,
    api_base: str,
    api_key: str,
    model_name: str,
) -> dict[str, Any] | None:
    """新增模型。场景默认模型在「配置 → 场景默认模型」中单独设置。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM llm_model")
                row = cur.fetchone()
                next_order = int(row["next_order"]) if row else 1
                cur.execute(
                    """
                    INSERT INTO llm_model (name, api_base, api_key, model_name, is_default, sort_order)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (name.strip(), api_base.strip(), api_key or "", model_name.strip(), 0, next_order),
                )
                conn.commit()
                new_id = cur.lastrowid
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, api_base, api_key, model_name, is_default, sort_order FROM llm_model WHERE id = %s",
                    (new_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "apiBase": str(row.get("api_base") or ""),
            "apiKey": str(row.get("api_key") or ""),
            "modelName": str(row.get("model_name") or ""),
            "isDefault": False,
        }
    except Exception:
        return None


def update_llm_model(
    model_id: int,
    name: str,
    api_base: str,
    api_key: str,
    model_name: str,
) -> dict[str, Any] | None:
    """更新模型（不修改 is_default 列，该字段已不再使用）。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE llm_model
                    SET name = %s, api_base = %s, api_key = %s, model_name = %s
                    WHERE id = %s
                    """,
                    (name.strip(), api_base.strip(), api_key or "", model_name.strip(), model_id),
                )
                conn.commit()
                if cur.rowcount == 0:
                    return None
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, api_base, api_key, model_name, is_default, sort_order FROM llm_model WHERE id = %s",
                    (model_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "apiBase": str(row.get("api_base") or ""),
            "apiKey": str(row.get("api_key") or ""),
            "modelName": str(row.get("model_name") or ""),
            "isDefault": False,
        }
    except Exception:
        return None


def delete_llm_model(model_id: int) -> bool:
    """软删除模型（设置 enable=0）"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("UPDATE llm_model SET enable = 0 WHERE id = %s", (model_id,))
                conn.commit()
                return cur.rowcount > 0
        finally:
            conn.close()
    except Exception:
        return False
