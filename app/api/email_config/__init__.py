"""
邮箱（SMTP）配置 - 读写 system_config.config_key = email
保存前进行 SMTP 连接与认证检测。
"""
from __future__ import annotations

import json
import smtplib
import ssl
from typing import Any

import pymysql

from config import settings

EMAIL_CONFIG_KEY = "email"


def _get_connection():
    return pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )


def _default_public() -> dict[str, Any]:
    return {
        "smtpHost": "",
        "smtpPort": "465",
        "email": "",
        "hasPassword": False,
    }


def _load_raw_object() -> dict[str, Any]:
    """从库中读取 email JSON，解析失败返回空 dict。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT config_value FROM system_config WHERE config_key = %s",
                    (EMAIL_CONFIG_KEY,),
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


def get_email_config() -> dict[str, Any]:
    """返回不含密码的邮箱配置，供前端展示。"""
    raw = _load_raw_object()
    pwd = str(raw.get("password") or "")
    return {
        "smtpHost": str(raw.get("smtpHost") or ""),
        "smtpPort": str(raw.get("smtpPort") or "465"),
        "email": str(raw.get("email") or ""),
        "hasPassword": bool(pwd),
    }


def _verify_smtp(host: str, port: int, user: str, password: str, timeout: float = 15.0) -> None:
    """
    连接 SMTP 并尝试登录。
    - 465：SMTP_SSL
    - 其它端口：SMTP，若支持则 STARTTLS
    """
    ctx = ssl.create_default_context()
    server: smtplib.SMTP | smtplib.SMTP_SSL | None = None
    try:
        if port == 465:
            server = smtplib.SMTP_SSL(host, port, timeout=timeout, context=ctx)
        else:
            server = smtplib.SMTP(host, port, timeout=timeout)
            server.ehlo()
            if server.has_extn("starttls"):
                server.starttls(context=ctx)
                server.ehlo()
        if user and password:
            server.login(user, password)
    except smtplib.SMTPAuthenticationError as e:
        raise ValueError(
            "SMTP 认证失败，请检查发件邮箱与密码/授权码是否正确（企业邮箱常需使用授权码）"
        ) from e
    except smtplib.SMTPException as e:
        raise ValueError(f"SMTP 错误：{e}") from e
    except (TimeoutError, OSError) as e:
        raise ValueError(f"无法连接 SMTP 服务器（{host}:{port}）：{e}") from e
    finally:
        if server is not None:
            try:
                server.quit()
            except Exception:
                try:
                    server.close()
                except Exception:
                    pass


def save_email_config(
    smtp_host: str,
    smtp_port: str,
    email: str,
    password: str | None,
) -> dict[str, Any]:
    """
    校验 SMTP 通过后写入配置。
    password 传空字符串表示不修改已保存的密码（仍需合并后用于本次校验）。
    """
    host = (smtp_host or "").strip()
    port_str = (smtp_port or "").strip() or "465"
    mail = (email or "").strip()
    try:
        port = int(port_str)
    except ValueError as e:
        raise ValueError("SMTP 端口必须为有效数字") from e
    if port <= 0 or port > 65535:
        raise ValueError("SMTP 端口无效")
    if not host:
        raise ValueError("SMTP 服务器不能为空")
    if not mail:
        raise ValueError("发件邮箱不能为空")

    current = _load_raw_object()
    incoming_pw = "" if password is None else password
    effective_pw = incoming_pw if incoming_pw else str(current.get("password") or "")
    if not effective_pw:
        raise ValueError(
            "请填写邮箱密码或授权码；若此前已保存过密码，保存时请留空密码框以沿用已存密码"
        )

    _verify_smtp(host, port, mail, effective_pw, timeout=15.0)

    stored_pw = incoming_pw if incoming_pw else str(current.get("password") or "")
    payload = {
        "smtpHost": host,
        "smtpPort": port_str,
        "email": mail,
        "password": stored_pw,
    }

    json_str = json.dumps(payload, ensure_ascii=False)
    conn = _get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id FROM system_config WHERE config_key = %s LIMIT 1",
                (EMAIL_CONFIG_KEY,),
            )
            row = cur.fetchone()
            if row:
                cur.execute(
                    """
                    UPDATE system_config
                    SET config_value = %s, gmt_modified = CURRENT_TIMESTAMP(3)
                    WHERE config_key = %s
                    """,
                    (json_str, EMAIL_CONFIG_KEY),
                )
            else:
                cur.execute(
                    "INSERT INTO system_config (config_key, config_value) VALUES (%s, %s)",
                    (EMAIL_CONFIG_KEY, json_str),
                )
            conn.commit()
    finally:
        conn.close()

    return get_email_config()
