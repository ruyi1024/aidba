"""
LLM 模型配置模块 - 读写 llm_model 表
"""
from typing import Any

import pymysql

from config import settings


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
                "isDefault": bool(row.get("is_default")),
            })
        return result
    except Exception:
        return []


def create_llm_model(
    name: str,
    api_base: str,
    api_key: str,
    model_name: str,
    is_default: bool = False,
) -> dict[str, Any] | None:
    """新增模型。若 is_default=True，会将其他模型设为非默认。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                if is_default:
                    cur.execute("UPDATE llm_model SET is_default = 0")
                cur.execute("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM llm_model")
                row = cur.fetchone()
                next_order = int(row["next_order"]) if row else 1
                cur.execute(
                    """
                    INSERT INTO llm_model (name, api_base, api_key, model_name, is_default, sort_order)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (name.strip(), api_base.strip(), api_key or "", model_name.strip(), 1 if is_default else 0, next_order),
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
            "isDefault": bool(row.get("is_default")),
        }
    except Exception:
        return None


def update_llm_model(
    model_id: int,
    name: str,
    api_base: str,
    api_key: str,
    model_name: str,
    is_default: bool = False,
) -> dict[str, Any] | None:
    """更新模型。若 is_default=True，会将其他模型设为非默认。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                if is_default:
                    cur.execute("UPDATE llm_model SET is_default = 0")
                cur.execute(
                    """
                    UPDATE llm_model
                    SET name = %s, api_base = %s, api_key = %s, model_name = %s, is_default = %s
                    WHERE id = %s
                    """,
                    (name.strip(), api_base.strip(), api_key or "", model_name.strip(), 1 if is_default else 0, model_id),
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
            "isDefault": bool(row.get("is_default")),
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
