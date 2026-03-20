#!/usr/bin/env python3
"""
MySQL 元数据采集脚本 - 采集 MySQL 数据库、表、字段元数据

定时任务执行时，遍历 datasource 表中的所有启用数据源，
从 information_schema 采集数据库、表、列信息，写入 meta_database、meta_table、meta_column。
若记录已存在（按 host+port+database+table+column 唯一），则更新；否则新增。

运行方式：python -m task_scripts.mysql_meta_collector
或由调度器通过 subprocess 调用

前置条件：需先在 ai_dba 库执行 scripts/meta_tables.sql 创建 meta_database、meta_table、meta_column 表
"""

import sys
import traceback
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pymysql

from config import settings
from datasource import get_datasources, get_datasource_credentials

# 排除的系统库
EXCLUDE_SCHEMAS = ("information_schema", "performance_schema", "mysql", "sys")


def _get_ai_dba_conn():
    """获取 ai_dba 数据库连接（用于写入 meta_* 表）"""
    return pymysql.connect(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password,
        database=settings.mysql_database,
        charset="utf8mb4",
    )


def _connect_target(host: str, port: int) -> pymysql.Connection | None:
    """连接目标 MySQL 实例"""
    creds = get_datasource_credentials(host, port)
    if not creds:
        creds = {
            "host": settings.mysql_host,
            "port": settings.mysql_port,
            "user": settings.mysql_user,
            "password": settings.mysql_password,
        }
    try:
        conn = pymysql.connect(
            host=creds["host"],
            port=creds["port"],
            user=creds["user"],
            password=creds["password"],
            charset="utf8mb4",
        )
        return conn
    except Exception as e:
        print(f"[mysql_meta_collector] 连接 {host}:{port} 失败: {e}", file=sys.stderr)
        return None


def _truncate(s: str | None, max_len: int) -> str | None:
    if s is None:
        return None
    v = str(s).strip()
    return v[:max_len] if v else None


def _row_val(row: dict, *keys: str) -> str | None:
    """从行中取第一个存在的键的值（兼容 MySQL 返回 SCHEMA_NAME 或 schema_name）"""
    for k in keys:
        v = row.get(k)
        if v is not None and str(v).strip():
            return str(v).strip()
    return None


def _collect_from_datasource(
    ai_conn: pymysql.Connection,
    host: str,
    port: int,
    datasource_type: str,
) -> tuple[int, int, int]:
    """
    从单个数据源采集元数据并写入 meta_* 表。
    若记录已存在则更新，否则新增。每个元数据在表里只有一条数据。
    返回 (db_count, table_count, column_count)
    """
    target = _connect_target(host, port)
    if not target:
        print(f"[mysql_meta_collector] 无法连接 {host}:{port}", file=sys.stderr)
        return 0, 0, 0

    print(f"[mysql_meta_collector] 已连接 {host}:{port}，开始采集...", file=sys.stderr)

    port_str = str(port)
    now = datetime.now()
    db_count = table_count = column_count = 0

    try:
        with target.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute(
                """
                SELECT schema_name, default_character_set_name
                FROM information_schema.schemata
                WHERE schema_name NOT IN (%s, %s, %s, %s)
                ORDER BY schema_name
                """,
                EXCLUDE_SCHEMAS,
            )
            databases = cur.fetchall()

        if not databases:
            print(
                f"[mysql_meta_collector] {host}:{port} 未获取到数据库（已排除系统库），请检查实例是否有业务库",
                file=sys.stderr,
            )
            target.close()
            return 0, 0, 0

        db_names = [_row_val(d, "schema_name", "SCHEMA_NAME") or "" for d in databases]
        print(f"[mysql_meta_collector] {host}:{port} 获取到 {len(databases)} 个库: {', '.join(db_names[:10])}{'...' if len(db_names) > 10 else ''}",
              file=sys.stderr)

        with ai_conn.cursor(pymysql.cursors.DictCursor) as ai_cur:
            for db in databases:
                db_name = _truncate(_row_val(db, "schema_name", "SCHEMA_NAME"), 50)
                charset = _truncate(_row_val(db, "default_character_set_name", "DEFAULT_CHARACTER_SET_NAME"), 50)
                if not db_name:
                    continue

                ai_cur.execute(
                    "SELECT id FROM meta_database WHERE host=%s AND port=%s AND database_name=%s AND datasource_type=%s",
                    (host, port_str, db_name, datasource_type),
                )
                row = ai_cur.fetchone()
                if row:
                    ai_cur.execute(
                        """
                        UPDATE meta_database SET schema_name=%s, characters=%s, gmt_updated=%s
                        WHERE id=%s
                        """,
                        (db_name, charset, now, row["id"]),
                    )
                else:
                    ai_cur.execute(
                        """
                        INSERT INTO meta_database
                        (datasource_type, host, port, database_name, schema_name, characters, is_deleted, gmt_created, gmt_updated)
                        VALUES (%s, %s, %s, %s, %s, %s, 0, %s, %s)
                        """,
                        (datasource_type, host, port_str, db_name, db_name, charset, now, now),
                    )
                db_count += 1

            for db in databases:
                db_name = _truncate(_row_val(db, "schema_name", "SCHEMA_NAME"), 50)
                if not db_name:
                    continue

                with target.cursor(pymysql.cursors.DictCursor) as cur:
                    cur.execute(
                        """
                        SELECT table_name, table_type, table_comment, table_collation
                        FROM information_schema.tables
                        WHERE table_schema = %s
                        ORDER BY table_name
                        """,
                        (db_name,),
                    )
                    tables = cur.fetchall()

                for tbl in tables:
                    tbl_name = _truncate(_row_val(tbl, "table_name", "TABLE_NAME"), 50)
                    tbl_type = _truncate(_row_val(tbl, "table_type", "TABLE_TYPE"), 50) or "BASE TABLE"
                    tbl_comment = _truncate(_row_val(tbl, "table_comment", "TABLE_COMMENT"), 50)
                    tbl_collation = _truncate(_row_val(tbl, "table_collation", "TABLE_COLLATION"), 50)
                    if not tbl_name:
                        continue

                    ai_cur.execute(
                        "SELECT id FROM meta_table WHERE host=%s AND port=%s AND database_name=%s AND table_name=%s AND datasource_type=%s",
                        (host, port_str, db_name, tbl_name, datasource_type),
                    )
                    row = ai_cur.fetchone()
                    if row:
                        ai_cur.execute(
                            """
                            UPDATE meta_table SET table_type=%s, table_comment=%s, characters=%s, gmt_updated=%s
                            WHERE id=%s
                            """,
                            (tbl_type, tbl_comment, tbl_collation, now, row["id"]),
                        )
                    else:
                        ai_cur.execute(
                            """
                            INSERT INTO meta_table
                            (datasource_type, host, port, database_name, table_type, table_name, table_comment, characters, is_deleted, gmt_created, gmt_updated)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 0, %s, %s)
                            """,
                            (datasource_type, host, port_str, db_name, tbl_type, tbl_name, tbl_comment, tbl_collation, now, now),
                        )
                    table_count += 1

                    with target.cursor(pymysql.cursors.DictCursor) as col_cur:
                        col_cur.execute(
                            """
                            SELECT column_name, column_comment, data_type, is_nullable,
                                   column_default, ordinal_position, character_maximum_length
                            FROM information_schema.columns
                            WHERE table_schema = %s AND table_name = %s
                            ORDER BY ordinal_position
                            """,
                            (db_name, tbl_name),
                        )
                        columns = col_cur.fetchall()

                    for col in columns:
                        col_name = _truncate(_row_val(col, "column_name", "COLUMN_NAME"), 50)
                        col_comment = _truncate(_row_val(col, "column_comment", "COLUMN_COMMENT"), 50)
                        data_type = _truncate(_row_val(col, "data_type", "DATA_TYPE"), 50)
                        is_nullable = _truncate(_row_val(col, "is_nullable", "IS_NULLABLE"), 50)
                        default_val = col.get("column_default") or col.get("COLUMN_DEFAULT")
                        if default_val is not None:
                            default_val = _truncate(str(default_val), 50)
                        ordinal = int(col.get("ordinal_position") or col.get("ORDINAL_POSITION") or 0)
                        char_max = col.get("character_maximum_length") or col.get("CHARACTER_MAXIMUM_LENGTH")
                        characters = _truncate(str(char_max), 100) if char_max is not None else None
                        if not col_name:
                            continue

                        ai_cur.execute(
                            "SELECT id FROM meta_column WHERE host=%s AND port=%s AND database_name=%s AND table_name=%s AND column_name=%s AND datasource_type=%s",
                            (host, port_str, db_name, tbl_name, col_name, datasource_type),
                        )
                        row = ai_cur.fetchone()
                        if row:
                            ai_cur.execute(
                                """
                                UPDATE meta_column SET column_comment=%s, data_type=%s, is_nullable=%s,
                                default_value=%s, ordinal_position=%s, characters=%s, gmt_updated=%s
                                WHERE id=%s
                                """,
                                (col_comment, data_type, is_nullable, default_val, ordinal, characters, now, row["id"]),
                            )
                        else:
                            ai_cur.execute(
                                """
                                INSERT INTO meta_column
                                (datasource_type, host, port, database_name, table_name, column_name,
                                 column_comment, data_type, is_nullable, default_value, ordinal_position,
                                 characters, is_deleted, gmt_created, gmt_updated)
                                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, %s, %s)
                                """,
                                (
                                    datasource_type,
                                    host,
                                    port_str,
                                    db_name,
                                    tbl_name,
                                    col_name,
                                    col_comment,
                                    data_type,
                                    is_nullable,
                                    default_val,
                                    ordinal,
                                    characters,
                                    now,
                                    now,
                                ),
                            )
                        column_count += 1

        ai_conn.commit()
    finally:
        target.close()

    return db_count, table_count, column_count


def _ensure_meta_tables(ai_conn: pymysql.Connection) -> bool:
    """检查 meta_* 表是否存在，不存在则提示并返回 False"""
    try:
        with ai_conn.cursor() as cur:
            for tbl in ("meta_database", "meta_table", "meta_column"):
                cur.execute(
                    "SELECT 1 FROM information_schema.tables "
                    "WHERE table_schema = %s AND table_name = %s LIMIT 1",
                    (settings.mysql_database, tbl),
                )
                if not cur.fetchone():
                    print(
                        f"[mysql_meta_collector] 表 {tbl} 不存在，请先执行 scripts/meta_tables.sql 建表",
                        file=sys.stderr,
                    )
                    return False
    except Exception as e:
        print(f"[mysql_meta_collector] 检查表失败: {e}", file=sys.stderr)
        return False
    return True


def main() -> int:
    """采集任务入口"""
    try:
        datasources = get_datasources()
        if not datasources:
            from datasource import _fallback_datasources
            datasources = _fallback_datasources()

        print(f"[mysql_meta_collector] 待采集数据源数: {len(datasources)}", file=sys.stderr)

        ai_conn = _get_ai_dba_conn()
        if not _ensure_meta_tables(ai_conn):
            return 1

        total_db = total_tbl = total_col = 0

        try:
            for ds in datasources:
                host = str(ds.get("host") or "127.0.0.1")
                port = int(ds.get("port") or 3306)
                ds_type = str(ds.get("datasourceType") or "mysql")
                print(f"[mysql_meta_collector] 采集数据源: {host}:{port} (type={ds_type})", file=sys.stderr)
                db_n, tbl_n, col_n = _collect_from_datasource(ai_conn, host, port, ds_type)
                total_db += db_n
                total_tbl += tbl_n
                total_col += col_n
                if db_n or tbl_n or col_n:
                    print(
                        f"[mysql_meta_collector] {host}:{port} 采集: {db_n} 库, {tbl_n} 表, {col_n} 列",
                        file=sys.stderr,
                    )
        finally:
            ai_conn.close()

        print(
            f"[mysql_meta_collector] 完成，共 {total_db} 库, {total_tbl} 表, {total_col} 列",
            file=sys.stderr,
        )
        if total_db == 0 and total_tbl == 0 and total_col == 0:
            print(
                "[mysql_meta_collector] 未采集到任何数据，请检查：1.数据源连接是否正常 2.目标实例是否有业务库 3.任务日志中的详细输出",
                file=sys.stderr,
            )
            return 1
        return 0
    except Exception as e:
        print(f"[mysql_meta_collector] 错误: {e}", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
