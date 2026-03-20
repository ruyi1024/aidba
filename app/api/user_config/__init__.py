"""
用户配置模块 - 读写 users 表，密码使用 bcrypt 加密存储
"""
from typing import Any

import bcrypt
import pymysql

from config import settings


def _hash_password(password: str) -> str:
    """使用 bcrypt 对密码进行哈希存储"""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """验证密码是否与哈希值匹配，用于登录校验"""
    if not hashed_password or not plain_password:
        return False
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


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


def _row_to_dict(row: dict) -> dict[str, Any]:
    """将数据库行转为 API 返回格式"""
    return {
        "id": str(row.get("id", "")),
        "username": str(row.get("username") or ""),
        "chineseName": str(row.get("chinese_name") or ""),
        "admin": bool(row.get("admin")),
        "remark": str(row.get("remark") or ""),
        "createdAt": str(row.get("created_at") or "")[:19] if row.get("created_at") else "",
        "updatedAt": str(row.get("updated_at") or "")[:19] if row.get("updated_at") else "",
        "lastLogin": str(row.get("last_login") or "")[:19] if row.get("last_login") else "",
    }


def list_users() -> list[dict[str, Any]]:
    """获取用户列表，按 id 升序"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, username, chinese_name, admin, remark, created_at, updated_at, last_login
                    FROM users
                    ORDER BY id ASC
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()
        return [_row_to_dict(r) for r in rows]
    except Exception:
        return []


def get_user_by_id(user_id: int) -> dict[str, Any] | None:
    """根据 id 获取用户详情（不含密码）"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, username, chinese_name, admin, remark, created_at, updated_at, last_login
                    FROM users
                    WHERE id = %s
                    """,
                    (user_id,),
                )
                row = cur.fetchone()
        finally:
            conn.close()
        return _row_to_dict(row) if row else None
    except Exception:
        return None


def create_user(
    username: str,
    password: str,
    chinese_name: str = "",
    admin: bool = False,
    remark: str = "",
) -> dict[str, Any] | None:
    """新增用户"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                hashed = _hash_password(password) if password else ""
                cur.execute(
                    """
                    INSERT INTO users (username, password, chinese_name, admin, remark, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s, NOW(3), NOW(3))
                    """,
                    (username.strip(), hashed, chinese_name.strip(), 1 if admin else 0, remark.strip()),
                )
                conn.commit()
                new_id = cur.lastrowid
            return get_user_by_id(new_id)
        finally:
            conn.close()
    except Exception:
        return None


def update_user(
    user_id: int,
    username: str,
    chinese_name: str = "",
    admin: bool = False,
    remark: str = "",
    password: str | None = None,
) -> dict[str, Any] | None:
    """更新用户。password 为 None 或空时不修改密码"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                if password is not None and password.strip():
                    hashed = _hash_password(password)
                    cur.execute(
                        """
                        UPDATE users
                        SET username = %s, password = %s, chinese_name = %s, admin = %s, remark = %s, updated_at = NOW(3)
                        WHERE id = %s
                        """,
                        (username.strip(), hashed, chinese_name.strip(), 1 if admin else 0, remark.strip(), user_id),
                    )
                else:
                    cur.execute(
                        """
                        UPDATE users
                        SET username = %s, chinese_name = %s, admin = %s, remark = %s, updated_at = NOW(3)
                        WHERE id = %s
                        """,
                        (username.strip(), chinese_name.strip(), 1 if admin else 0, remark.strip(), user_id),
                    )
                conn.commit()
            return get_user_by_id(user_id)
        finally:
            conn.close()
    except Exception:
        return None


def delete_user(user_id: int) -> bool:
    """删除用户"""
    try:
        conn = _get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM users WHERE id = %s", (user_id,))
                conn.commit()
                return cur.rowcount > 0
        finally:
            conn.close()
    except Exception:
        return False


def authenticate_user(username: str, password: str) -> dict[str, Any] | None:
    """
    验证用户名和密码，登录成功时更新 last_login。
    返回用户信息（不含密码），失败返回 None。
    """
    if not username or not password:
        return None
    try:
        conn = _get_connection()
        try:
            with conn.cursor(pymysql.cursors.DictCursor) as cur:
                cur.execute(
                    "SELECT id, username, password, chinese_name, admin, remark FROM users WHERE username = %s",
                    (username.strip(),),
                )
                row = cur.fetchone()
            if not row:
                return None
            hashed = row.get("password") or ""
            if not verify_password(password, hashed):
                return None
            # 更新最后登录时间
            with conn.cursor() as cur:
                cur.execute("UPDATE users SET last_login = NOW(3) WHERE id = %s", (row["id"],))
                conn.commit()
            return _row_to_dict(row)
        finally:
            conn.close()
    except Exception:
        return None
