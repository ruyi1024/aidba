#!/usr/bin/env python3
"""
初始化管理员账号（仅当 users 表为空时执行）
用法：在 app/api 目录下执行 python seed_admin_user.py
"""
import sys

try:
    import bcrypt
    import pymysql
except ImportError as e:
    print(f"依赖缺失: {e}，请执行 pip install bcrypt pymysql")
    sys.exit(1)

from config import settings

DEFAULT_USER = "admin"
DEFAULT_PASS = "admin888"


def main():
    conn = pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )
    try:
        with conn.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute(
                "SELECT 1 FROM information_schema.tables WHERE table_schema = %s AND table_name = 'users'",
                (settings.mysql_database,),
            )
            if not cur.fetchone():
                print("users 表不存在，请先执行 scripts/01_schema.sql")
                sys.exit(1)
            cur.execute("SELECT COUNT(*) AS cnt FROM users")
            if cur.fetchone()["cnt"] > 0:
                print("users 表已有数据，跳过初始化")
                return
            hashed = bcrypt.hashpw(DEFAULT_PASS.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
            cur.execute(
                """
                INSERT INTO users (username, password, chinese_name, admin, remark, created_at, updated_at)
                VALUES (%s, %s, %s, 1, %s, NOW(3), NOW(3))
                """,
                (DEFAULT_USER, hashed, "管理员", "初始管理员账号"),
            )
            conn.commit()
            print(f"已创建管理员账号: {DEFAULT_USER} / {DEFAULT_PASS}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
