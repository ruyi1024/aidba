"""
数据源模块 - 从 ai_dba 数据库的 datasource 表读取数据源列表
密码加密存储，读取时解密。
"""
from typing import Any

import pymysql

from config import settings
from crypto_util import decrypt_password, encrypt_password

# 使用 PyMySQL 即可建立连接的类型（MySQL 协议）
MYSQL_LIKE_TYPES = frozenset({"mysql", "greatsql", "tidb", "doris"})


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


def get_datasources() -> list[dict[str, Any]]:
    """
    从 datasource 表获取数据源列表，每个元素含 name, host, port。
    仅返回 enable=1 的记录，不包含密码。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, host, port, datasource_type FROM datasource WHERE enable = 1 ORDER BY id"
                )
                rows = cur.fetchall()
        finally:
            conn.close()

        result = []
        for row in rows:
            name = row.get("name") or f"{row.get('host', '')}:{row.get('port', 3306)}"
            result.append({
                "id": row.get("id"),
                "name": name,
                "host": str(row.get("host") or "127.0.0.1"),
                "port": int(row.get("port") or 3306),
                "datasourceType": str(row.get("datasource_type") or "mysql"),
            })
        return result
    except Exception:
        return _fallback_datasources()


def get_datasource_credentials(host: str, port: int) -> dict[str, Any] | None:
    """
    根据 host、port 从 datasource 表获取连接凭证。
    返回含 host, port, user, password 的字典，用于建立连接。
    """
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT host, port, `user`, pass FROM datasource "
                    "WHERE host = %s AND port = %s AND enable = 1 LIMIT 1",
                    (host, port),
                )
                row = cur.fetchone()
        finally:
            conn.close()

        if not row:
            return None
        pass_raw = str(row.get("pass") or "")
        return {
            "host": str(row.get("host") or "127.0.0.1"),
            "port": int(row.get("port") or 3306),
            "user": str(row.get("user") or ""),
            "password": decrypt_password(pass_raw),
        }
    except Exception:
        return None


def verify_mysql_like_connection(
    host: str,
    port: int,
    user: str,
    password: str,
    datasource_type: str = "mysql",
    *,
    timeout: int = 8,
) -> None:
    """
    对 MySQL 协议类数据源做连接检测（TCP + 认证）。
    非 mysql/greatsql/tidb/doris 的类型跳过检测。
    """
    t = (datasource_type or "mysql").strip().lower()
    if t not in MYSQL_LIKE_TYPES:
        return
    h = (host or "").strip()
    u = (user or "").strip()
    if not h:
        raise ValueError("主机地址不能为空")
    if not u:
        raise ValueError("用户名不能为空")
    p = int(port) if port is not None else 3306
    if p <= 0 or p > 65535:
        raise ValueError("端口无效")
    try:
        conn = pymysql.connect(
            host=h,
            port=p,
            user=u,
            password=password or "",
            connect_timeout=timeout,
            read_timeout=timeout,
            write_timeout=timeout,
            charset="utf8mb4",
        )
        try:
            conn.ping(reconnect=False)
        finally:
            conn.close()
    except pymysql.Error as e:
        raise ValueError(f"MySQL 连接失败：{e}") from e
    except OSError as e:
        raise ValueError(f"无法连接数据库服务器（{h}:{p}）：{e}") from e


def get_datasource_password_plain_by_id(ds_id: int) -> str:
    """读取已保存的明文密码（用于更新时留空密码框仍可做连接检测）。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute("SELECT pass FROM datasource WHERE id = %s LIMIT 1", (ds_id,))
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return ""
        return decrypt_password(str(row.get("pass") or ""))
    except Exception:
        return ""


def _fallback_datasources() -> list[dict[str, Any]]:
    """datasource 表不存在或查询失败时，使用配置中的 MySQL 作为唯一数据源"""
    return [{
        "id": None,
        "name": "默认",
        "host": settings.mysql_host,
        "port": settings.mysql_port,
        "datasourceType": "mysql",
    }]


def list_datasources_for_config() -> list[dict[str, Any]]:
    """获取所有数据源（含禁用），用于配置管理。不返回密码。"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, host, port, datasource_type, enable FROM datasource ORDER BY id"
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        return [
            {
                "id": str(row.get("id", "")),
                "name": str(row.get("name") or ""),
                "host": str(row.get("host") or "127.0.0.1"),
                "port": int(row.get("port") or 3306),
                "datasourceType": str(row.get("datasource_type") or "mysql"),
                "enable": bool(row.get("enable", 1)),
            }
            for row in rows
        ]
    except Exception:
        return []


def get_datasource_by_id(ds_id: int) -> dict[str, Any] | None:
    """根据 id 获取数据源详情（含 user，不含密码）"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, host, port, `user`, datasource_type, enable FROM datasource WHERE id = %s",
                    (ds_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "host": str(row.get("host") or "127.0.0.1"),
            "port": int(row.get("port") or 3306),
            "user": str(row.get("user") or ""),
            "datasourceType": str(row.get("datasource_type") or "mysql"),
            "enable": bool(row.get("enable", 1)),
        }
    except Exception:
        return None


def create_datasource(
    name: str,
    host: str,
    port: int,
    user: str,
    password: str,
    datasource_type: str = "mysql",
    enable: bool = True,
) -> dict[str, Any] | None:
    """新增数据源"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                pass_enc = encrypt_password(password)
                cur.execute(
                    """
                    INSERT INTO datasource (name, host, port, `user`, pass, datasource_type, enable)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (name.strip(), host.strip(), port, user.strip(), pass_enc, datasource_type.strip() or "mysql", 1 if enable else 0),
                )
                conn.commit()
                new_id = cur.lastrowid
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, host, port, datasource_type, enable FROM datasource WHERE id = %s",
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
            "host": str(row.get("host") or "127.0.0.1"),
            "port": int(row.get("port") or 3306),
            "datasourceType": str(row.get("datasource_type") or "mysql"),
            "enable": bool(row.get("enable", 1)),
        }
    except Exception:
        return None


def update_datasource(
    ds_id: int,
    name: str,
    host: str,
    port: int,
    user: str,
    password: str | None,
    datasource_type: str = "mysql",
    enable: bool = True,
) -> dict[str, Any] | None:
    """更新数据源。password 为 None 或空时不更新密码。"""
    try:
        conn = _get_connection()
        try:
            if password is not None and password.strip():
                pass_enc = encrypt_password(password)
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        UPDATE datasource SET name=%s, host=%s, port=%s, `user`=%s, pass=%s, datasource_type=%s, enable=%s
                        WHERE id=%s
                        """,
                        (name.strip(), host.strip(), port, user.strip(), pass_enc, datasource_type.strip() or "mysql", 1 if enable else 0, ds_id),
                    )
            else:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        UPDATE datasource SET name=%s, host=%s, port=%s, `user`=%s, datasource_type=%s, enable=%s
                        WHERE id=%s
                        """,
                        (name.strip(), host.strip(), port, user.strip(), datasource_type.strip() or "mysql", 1 if enable else 0, ds_id),
                    )
            conn.commit()
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, name, host, port, datasource_type, enable FROM datasource WHERE id = %s",
                    (ds_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": str(row.get("name") or ""),
            "host": str(row.get("host") or "127.0.0.1"),
            "port": int(row.get("port") or 3306),
            "datasourceType": str(row.get("datasource_type") or "mysql"),
            "enable": bool(row.get("enable", 1)),
        }
    except Exception:
        return None


def delete_datasource(ds_id: int) -> bool:
    """删除数据源"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM datasource WHERE id = %s", (ds_id,))
                conn.commit()
                return cur.rowcount > 0
        finally:
            conn.close()
    except Exception:
        return False
