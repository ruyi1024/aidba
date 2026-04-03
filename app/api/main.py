"""
FastAPI 主应用 - AIDBA 后端服务
"""
import asyncio
import json
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from agent import run_agent, stream_agent
from config import settings
from database import get_db, init_db, list_databases
from datasource import (
    create_datasource,
    delete_datasource,
    get_datasource_by_id,
    get_datasource_credentials,
    get_datasource_password_plain_by_id,
    get_datasources,
    list_datasources_for_config,
    update_datasource,
    verify_mysql_like_connection,
)
from datasource_type import list_datasource_types
from metrics import get_metrics_timeseries
from connection_stats import fetch_connection_stats_for_instance
from llm_config import (
    create_llm_model,
    delete_llm_model,
    get_llm_defaults,
    get_llm_model_api_key_by_id,
    list_llm_models,
    set_llm_defaults,
    update_llm_model,
    verify_openai_compatible_chat,
)
from langchain_core.messages import HumanMessage, SystemMessage
from model.llm import get_llm
from prompts.locale import resolve_sql_perf_locale
from sql_performance_pipeline import (
    build_synthesis_system_prompt,
    collect_sql_performance_facts,
    parse_synthesis_footer,
    strip_synthesis_machine_tags,
)
from sql_performance_record import (
    extract_sql_from_message,
    insert_sql_performance_record,
    list_sql_performance_records,
)
from task_config import (
    create_scheduled_task,
    delete_scheduled_task,
    list_available_scripts,
    list_scheduled_tasks,
    update_scheduled_task,
)
from user_config import (
    authenticate_user,
    create_user,
    delete_user,
    get_user_by_id,
    list_users,
    update_user,
)
from email_config import get_email_config, save_email_config
from task_log import list_task_logs
from meta import get_schema_context
import re


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期"""
    # 启动时初始化数据库连接
    try:
        init_db()
    except Exception as e:
        print(f"[WARN] 数据库初始化失败: {e}，请检查 MYSQL_URI 配置")
    # 启动定时任务调度器
    try:
        from scheduler import start_scheduler
        start_scheduler()
    except Exception as e:
        print(f"[WARN] 定时任务调度器启动失败: {e}")
    yield
    # 关闭时清理
    try:
        from scheduler import shutdown_scheduler
        shutdown_scheduler()
    except Exception:
        pass


app = FastAPI(
    title="AIDBA API",
    description="AI 数据库管理员助手 API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ========== 请求/响应模型 ==========


class ChatMessage(BaseModel):
    role: str
    content: str


class DatasourceInfo(BaseModel):
    """数据源信息，用于请求中指定连接目标"""
    name: str
    host: str
    port: int
    database: str | None = None


class LlmModelCreate(BaseModel):
    name: str
    apiBase: str
    apiKey: str = ""
    modelName: str


class LlmModelUpdate(BaseModel):
    name: str
    apiBase: str
    apiKey: str = ""
    modelName: str


class LlmDefaultsUpdate(BaseModel):
    workbenchModelId: str = ""
    sqlPerformanceModelId: str = ""


class ScheduledTaskCreate(BaseModel):
    name: str
    scheduleType: str  # cron | interval
    cronExpression: str = ""
    intervalSeconds: int | None = None
    taskType: str = "inspection"
    scriptPath: str | None = ""  # 如 inspection.py，相对于 app/api/task_scripts/
    enable: bool = True


class ScheduledTaskUpdate(BaseModel):
    name: str
    scheduleType: str
    cronExpression: str = ""
    intervalSeconds: int | None = None
    taskType: str = "inspection"
    scriptPath: str | None = ""
    enable: bool = True


class EmailConfigPut(BaseModel):
    smtpHost: str = ""
    smtpPort: str = "465"
    email: str = ""
    password: str = ""


class LoginRequest(BaseModel):
    username: str
    password: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = []
    datasource: DatasourceInfo | None = None
    progress: bool = False  # True 时流式返回工具执行进度
    record_performance: bool = False  # True 时分析完成后写入 sql_performance_record

    def to_messages(self) -> list[dict[str, Any]]:
        return [{"role": m.role, "content": m.content} for m in self.messages]


class SqlPerformanceStreamRequest(BaseModel):
    """SQL 性能分析专用流式接口：后端固定完成 EXPLAIN 等采集后再调用 LLM 写结论。"""
    sql: str
    datasource: DatasourceInfo
    record_performance: bool = True
    # UI 语言：en | zh；若 SQL 中含中文注释等则以自动推断为准
    locale: str | None = None


class Nl2SqlRequest(BaseModel):
    """自然语言转 SQL 单次查询请求"""
    datasource: DatasourceInfo
    database: str
    natural_language: str


# ========== API 路由 ==========


@app.post("/api/v1/auth/login")
async def login_api(body: LoginRequest):
    """登录：校验 users 表，成功返回用户信息并更新 last_login"""
    user = authenticate_user(body.username, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="账号或密码错误")
    return user


@app.get("/")
async def root():
    return {"service": "AIDBA API", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/v1/datasources")
async def list_datasources():
    """获取数据源列表，每个元素含 name, host, port"""
    return get_datasources()


@app.get("/api/v1/datasource-types")
async def list_datasource_types_api():
    """获取数据源类型列表（MySQL、GreatSQL、PostgreSQL、Doris、TiDB、ClickHouse 等）"""
    return list_datasource_types()


@app.get("/api/v1/metrics")
async def get_metrics_api(host: str, port: int = 3306, time_point: str | None = None):
    """获取指定实例的 mysql_metrics 时序数据。time_point 可选，指定则查询该时间点前后 5 分钟，否则默认近 10 分钟"""
    return get_metrics_timeseries(host, port, time_point)


@app.get("/api/v1/connection-stats")
async def connection_stats_api(host: str, port: int = 3306, database: str | None = None):
    """连接会话分析核心指标（max_connections、总连接、活动、等待），供右侧柱状图"""
    creds = get_datasource_credentials(host, port)
    if not creds:
        raise HTTPException(status_code=404, detail="未找到该实例的数据源配置或凭证")
    db = (database or "").strip() or settings.mysql_database
    ds = {**creds, "database": db}
    try:
        return fetch_connection_stats_for_instance(ds)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"读取连接信息失败: {e}")


@app.get("/api/v1/config/datasources")
async def list_datasources_config_api():
    """获取数据源列表（配置用，含禁用）"""
    return list_datasources_for_config()


@app.get("/api/v1/config/datasources/{ds_id}")
async def get_datasource_api(ds_id: int):
    """获取数据源详情（编辑用）"""
    result = get_datasource_by_id(ds_id)
    if not result:
        raise HTTPException(status_code=404, detail="数据源不存在")
    return result


class DatasourceCreate(BaseModel):
    name: str
    host: str
    port: int = 3306
    user: str
    password: str
    datasourceType: str = "mysql"
    enable: bool = True


class DatasourceUpdate(BaseModel):
    name: str
    host: str
    port: int = 3306
    user: str
    password: str = ""  # 空表示不修改
    datasourceType: str = "mysql"
    enable: bool = True


@app.post("/api/v1/config/datasources")
async def create_datasource_api(body: DatasourceCreate):
    """新增数据源"""
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="名称不能为空")
    if not body.host.strip():
        raise HTTPException(status_code=400, detail="主机不能为空")
    if not body.user.strip():
        raise HTTPException(status_code=400, detail="用户名不能为空")
    ds_type = (body.datasourceType or "mysql").strip() or "mysql"
    try:
        verify_mysql_like_connection(
            body.host,
            body.port,
            body.user,
            body.password,
            ds_type,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    result = create_datasource(
        name=body.name,
        host=body.host,
        port=body.port,
        user=body.user,
        password=body.password,
        datasource_type=body.datasourceType or "mysql",
        enable=body.enable,
    )
    if not result:
        raise HTTPException(status_code=500, detail="创建失败")
    return result


@app.put("/api/v1/config/datasources/{ds_id}")
async def update_datasource_api(ds_id: int, body: DatasourceUpdate):
    """更新数据源"""
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="名称不能为空")
    if not body.host.strip():
        raise HTTPException(status_code=400, detail="主机不能为空")
    if not body.user.strip():
        raise HTTPException(status_code=400, detail="用户名不能为空")
    if not get_datasource_by_id(ds_id):
        raise HTTPException(status_code=404, detail="数据源不存在")
    ds_type = (body.datasourceType or "mysql").strip() or "mysql"
    eff_pw = body.password.strip() if body.password.strip() else get_datasource_password_plain_by_id(ds_id)
    try:
        verify_mysql_like_connection(
            body.host,
            body.port,
            body.user,
            eff_pw,
            ds_type,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    result = update_datasource(
        ds_id=ds_id,
        name=body.name,
        host=body.host,
        port=body.port,
        user=body.user,
        password=body.password.strip() or None,
        datasource_type=body.datasourceType or "mysql",
        enable=body.enable,
    )
    if not result:
        raise HTTPException(status_code=404, detail="数据源不存在或更新失败")
    return result


@app.delete("/api/v1/config/datasources/{ds_id}")
async def delete_datasource_api(ds_id: int):
    """删除数据源"""
    if not delete_datasource(ds_id):
        raise HTTPException(status_code=404, detail="数据源不存在或删除失败")
    return {"ok": True}


# ========== 用户配置 ==========


@app.get("/api/v1/config/users")
async def list_users_api():
    """获取用户列表"""
    return list_users()


@app.get("/api/v1/config/users/{user_id}")
async def get_user_api(user_id: int):
    """获取用户详情"""
    result = get_user_by_id(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="用户不存在")
    return result


class UserCreate(BaseModel):
    username: str
    password: str
    chineseName: str = ""
    admin: bool = False
    remark: str = ""


class UserUpdate(BaseModel):
    username: str
    password: str = ""  # 空表示不修改
    chineseName: str = ""
    admin: bool = False
    remark: str = ""


@app.post("/api/v1/config/users")
async def create_user_api(body: UserCreate):
    """新增用户"""
    if not body.username.strip():
        raise HTTPException(status_code=400, detail="用户名不能为空")
    if not body.password.strip():
        raise HTTPException(status_code=400, detail="密码不能为空")
    result = create_user(
        username=body.username,
        password=body.password,
        chinese_name=body.chineseName or "",
        admin=body.admin,
        remark=body.remark or "",
    )
    if not result:
        raise HTTPException(status_code=500, detail="创建失败")
    return result


@app.put("/api/v1/config/users/{user_id}")
async def update_user_api(user_id: int, body: UserUpdate):
    """更新用户"""
    if not body.username.strip():
        raise HTTPException(status_code=400, detail="用户名不能为空")
    result = update_user(
        user_id=user_id,
        username=body.username,
        chinese_name=body.chineseName or "",
        admin=body.admin,
        remark=body.remark or "",
        password=body.password.strip() or None,
    )
    if not result:
        raise HTTPException(status_code=404, detail="用户不存在或更新失败")
    return result


@app.delete("/api/v1/config/users/{user_id}")
async def delete_user_api(user_id: int):
    """删除用户"""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="用户不存在或删除失败")
    return {"ok": True}


@app.get("/api/v1/config/email")
async def get_email_config_api():
    """获取邮箱（SMTP）配置（不含密码原文）"""
    return get_email_config()


@app.put("/api/v1/config/email")
async def put_email_config_api(body: EmailConfigPut):
    """更新邮箱配置；保存前会检测 SMTP 连接与认证"""
    try:
        return save_email_config(
            smtp_host=body.smtpHost,
            smtp_port=body.smtpPort or "465",
            email=body.email,
            password=body.password,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存邮箱配置失败：{e}") from e


@app.get("/api/v1/config/models")
async def list_models_api():
    """获取模型配置列表"""
    return list_llm_models()


@app.get("/api/v1/config/llm-defaults")
async def get_llm_defaults_api():
    """获取场景默认模型（AI 工作台 / AI SQL 性能分析）"""
    return get_llm_defaults()


@app.put("/api/v1/config/llm-defaults")
async def put_llm_defaults_api(body: LlmDefaultsUpdate):
    """设置场景默认模型（两个场景均须指定已启用的模型）"""
    try:
        return set_llm_defaults(body.workbenchModelId, body.sqlPerformanceModelId)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@app.post("/api/v1/config/models")
async def create_model_api(body: LlmModelCreate):
    """新增模型配置"""
    if not body.name.strip() or not body.apiBase.strip() or not body.modelName.strip():
        raise HTTPException(status_code=400, detail="name、apiBase、modelName 不能为空")
    try:
        verify_openai_compatible_chat(
            body.apiBase,
            body.apiKey or "",
            body.modelName,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    result = create_llm_model(
        name=body.name,
        api_base=body.apiBase,
        api_key=body.apiKey,
        model_name=body.modelName,
    )
    if not result:
        raise HTTPException(status_code=500, detail="创建失败")
    return result


@app.put("/api/v1/config/models/{model_id}")
async def update_model_api(model_id: int, body: LlmModelUpdate):
    """更新模型配置"""
    if not body.name.strip() or not body.apiBase.strip() or not body.modelName.strip():
        raise HTTPException(status_code=400, detail="name、apiBase、modelName 不能为空")
    eff_key = body.apiKey.strip() if body.apiKey.strip() else get_llm_model_api_key_by_id(model_id)
    try:
        verify_openai_compatible_chat(
            body.apiBase,
            eff_key,
            body.modelName,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    result = update_llm_model(
        model_id=model_id,
        name=body.name,
        api_base=body.apiBase,
        api_key=eff_key,
        model_name=body.modelName,
    )
    if not result:
        raise HTTPException(status_code=404, detail="模型不存在或更新失败")
    return result


@app.delete("/api/v1/config/models/{model_id}")
async def delete_model_api(model_id: int):
    """删除模型配置（软删除）"""
    if not delete_llm_model(model_id):
        raise HTTPException(status_code=404, detail="模型不存在或删除失败")
    return {"ok": True}


@app.get("/api/v1/config/tasks")
async def list_tasks_api():
    """获取定时任务列表"""
    return list_scheduled_tasks()


@app.get("/api/v1/config/tasks/scripts")
async def list_task_scripts_api():
    """获取可用的任务脚本列表（task_scripts 目录下的 .py 文件）"""
    return list_available_scripts()


@app.get("/api/v1/config/tasks/{task_id}/logs")
async def list_task_logs_api(task_id: int, status: str | None = None, limit: int = 100):
    """获取指定任务的执行日志"""
    logs = list_task_logs(task_id=task_id, status=status, limit=limit)
    return logs


@app.get("/api/v1/config/scheduler/status")
async def scheduler_status_api():
    """获取调度器状态，用于排查定时任务不执行问题"""
    try:
        from scheduler import _scheduler
        if _scheduler is None:
            return {"running": False, "message": "调度器未启动"}
        jobs = _scheduler.get_jobs()
        return {
            "running": True,
            "jobCount": len(jobs),
            "jobs": [
                {"id": j.id, "nextRun": str(j.next_run_time) if j.next_run_time else None}
                for j in jobs
            ],
        }
    except Exception as e:
        return {"running": False, "message": str(e)}


@app.post("/api/v1/config/tasks")
async def create_task_api(body: ScheduledTaskCreate):
    """新增定时任务"""
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="任务名称不能为空")
    if body.scheduleType not in ("cron", "interval"):
        raise HTTPException(status_code=400, detail="scheduleType 必须为 cron 或 interval")
    if body.scheduleType == "cron" and not body.cronExpression.strip():
        raise HTTPException(status_code=400, detail="Cron 表达式不能为空")
    if body.scheduleType == "interval" and (body.intervalSeconds is None or body.intervalSeconds < 1):
        raise HTTPException(status_code=400, detail="间隔秒数必须大于 0")
    script_path = (body.scriptPath or "").strip() or None
    result = create_scheduled_task(
        name=body.name,
        schedule_type=body.scheduleType,
        cron_expression=body.cronExpression or None,
        interval_seconds=body.intervalSeconds,
        task_type=body.taskType,
        script_path=script_path,
        enable=body.enable,
    )
    if not result:
        raise HTTPException(status_code=500, detail="创建失败")
    return result


@app.put("/api/v1/config/tasks/{task_id}")
async def update_task_api(task_id: int, body: ScheduledTaskUpdate):
    """更新定时任务"""
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="任务名称不能为空")
    if body.scheduleType not in ("cron", "interval"):
        raise HTTPException(status_code=400, detail="scheduleType 必须为 cron 或 interval")
    if body.scheduleType == "cron" and not body.cronExpression.strip():
        raise HTTPException(status_code=400, detail="Cron 表达式不能为空")
    if body.scheduleType == "interval" and (body.intervalSeconds is None or body.intervalSeconds < 1):
        raise HTTPException(status_code=400, detail="间隔秒数必须大于 0")
    result, err = update_scheduled_task(
        task_id=task_id,
        name=body.name,
        schedule_type=body.scheduleType,
        cron_expression=body.cronExpression or None,
        interval_seconds=body.intervalSeconds,
        task_type=body.taskType,
        script_path=(body.scriptPath or "").strip() or None,
        enable=body.enable,
    )
    if not result:
        status = 404 if "不存在" in (err or "") else 500
        raise HTTPException(status_code=status, detail=err or "更新失败")
    return result


@app.delete("/api/v1/config/tasks/{task_id}")
async def delete_task_api(task_id: int):
    """删除定时任务"""
    if not delete_scheduled_task(task_id):
        raise HTTPException(status_code=404, detail="任务不存在或删除失败")
    return {"ok": True}


@app.post("/api/v1/config/tasks/{task_id}/run")
async def run_task_now_api(task_id: int):
    """立即执行指定任务（手动触发）"""
    try:
        from scheduler import run_task_now
        if not run_task_now(task_id):
            raise HTTPException(status_code=404, detail="任务不存在")
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/v1/sql-performance-records")
async def list_sql_performance_records_api(limit: int = 100):
    """获取 SQL 性能分析日志，按 id 倒序"""
    records = list_sql_performance_records(limit=limit)
    # 序列化 datetime
    for r in records:
        if hasattr(r.get("gmt_create"), "isoformat"):
            r["gmt_create"] = r["gmt_create"].isoformat()
    return records


@app.get("/api/v1/databases")
async def list_databases_api(host: str, port: int = 3306):
    """根据数据源 host、port 获取该实例下的数据库列表（从 datasource 表读取连接凭证）"""
    try:
        creds = get_datasource_credentials(host, port)
        ds = creds if creds else {"host": host, "port": port}
        return list_databases(ds)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"获取数据库列表失败: {str(e)}")


def _enrich_datasource(ds: dict | None) -> dict | None:
    """从 datasource 表补充连接凭证"""
    if not ds:
        return None
    creds = get_datasource_credentials(str(ds.get("host", "")), int(ds.get("port", 3306)))
    if creds:
        return {**ds, "user": creds["user"], "password": creds["password"]}
    return ds


@app.post("/api/v1/chat")
async def chat(request: ChatRequest):
    """非流式聊天接口。执行 SQL 相关功能时需在请求中提供 datasource。"""
    messages = request.to_messages()
    if not messages:
        raise HTTPException(status_code=400, detail="messages 不能为空")

    ds = request.datasource.model_dump() if request.datasource else None
    ds = _enrich_datasource(ds)
    try:
        result = await asyncio.to_thread(run_agent, messages, ds)
        return {"content": result}
    except ValueError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"模型调用失败: {str(e)}")


@app.post("/api/v1/chat/stream")
async def chat_stream(request: ChatRequest):
    """SSE 流式聊天接口。request.progress=True 时返回工具执行进度。"""
    messages = request.to_messages()
    if not messages:
        raise HTTPException(status_code=400, detail="messages 不能为空")

    ds = request.datasource.model_dump() if request.datasource else None
    ds = _enrich_datasource(ds)

    async def event_generator():
        accumulated_result = ""
        try:
            async for chunk in stream_agent(messages, ds, yield_progress=request.progress):
                if chunk:
                    if isinstance(chunk, dict):
                        if chunk.get("type") == "content":
                            accumulated_result += chunk.get("content", "")
                        yield {
                            "event": "message",
                            "data": json.dumps(chunk),
                        }
                    else:
                        accumulated_result += chunk
                        yield {
                            "event": "message",
                            "data": json.dumps({"content": chunk}),
                        }
            # SQL 性能分析完成后写入记录（progress 或 record_performance 时）
            if (
                (request.progress or request.record_performance)
                and ds
                and ds.get("database")
                and accumulated_result
            ):
                last_msg = next(
                    (m.get("content", "") for m in messages if m.get("role") == "user"),
                    "",
                )
                sql_text = extract_sql_from_message(last_msg)
                if sql_text:
                    insert_sql_performance_record(
                        host=str(ds.get("host", "")),
                        port=int(ds.get("port", 3306)),
                        db_name=str(ds.get("database", "")),
                        sql_text=sql_text,
                        result=accumulated_result,
                        user_id="admin",
                        accuracy=None,
                    )
        except ValueError as e:
            yield {
                "event": "error",
                "data": json.dumps({"content": str(e)}),
            }
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"content": f"模型调用失败: {str(e)}"}),
            }

    return EventSourceResponse(event_generator())


@app.post("/api/v1/chat/sql-performance-stream")
async def sql_performance_stream(request: SqlPerformanceStreamRequest):
    """SSE：表结构+索引 → information_schema → EXPLAIN（确定性）→ 流式生成综合分析与 0～10 分评级。"""
    ds = _enrich_datasource(request.datasource.model_dump())
    if not ds or not (ds.get("database") or "").strip():
        raise HTTPException(status_code=400, detail="SQL 性能分析需要指定 datasource.database")
    sql = (request.sql or "").strip()
    if not sql:
        raise HTTPException(status_code=400, detail="sql 不能为空")

    reply_locale = resolve_sql_perf_locale(sql, request.locale)

    async def event_generator():
        accumulated = ""
        try:
            db = get_db(ds)
            schema = str(ds.get("database") or "").strip()

            facts, progress_msgs = await asyncio.to_thread(
                lambda: collect_sql_performance_facts(
                    db, schema, sql, locale=reply_locale
                )
            )
            for msg in progress_msgs:
                yield {
                    "event": "message",
                    "data": json.dumps({"type": "progress", "content": msg}, ensure_ascii=False),
                }

            if reply_locale.lower().startswith("zh"):
                user_content = f"## 待分析 SQL\n```sql\n{sql}\n```\n\n## 采集数据\n{facts}"
            else:
                user_content = f"## SQL to analyze\n```sql\n{sql}\n```\n\n## Collected facts\n{facts}"
            llm = get_llm("sql_performance")
            messages = [
                SystemMessage(content=build_synthesis_system_prompt(reply_locale)),
                HumanMessage(content=user_content),
            ]
            async for chunk in llm.astream(messages):
                piece = ""
                c = getattr(chunk, "content", None)
                if isinstance(c, str):
                    piece = c
                elif isinstance(c, list):
                    for block in c:
                        if isinstance(block, dict) and block.get("type") == "text":
                            piece += str(block.get("text", "") or "")
                        elif isinstance(block, str):
                            piece += block
                if piece:
                    accumulated += piece
                    yield {
                        "event": "message",
                        "data": json.dumps({"type": "content", "content": piece}, ensure_ascii=False),
                    }

            score, issues = parse_synthesis_footer(accumulated)
            yield {
                "event": "message",
                "data": json.dumps(
                    {"type": "sql_perf_meta", "score": score, "issues": issues},
                    ensure_ascii=False,
                ),
            }

            if request.record_performance and accumulated.strip():
                insert_sql_performance_record(
                    host=str(ds.get("host", "")),
                    port=int(ds.get("port", 3306)),
                    db_name=str(ds.get("database", "")),
                    sql_text=sql,
                    result=strip_synthesis_machine_tags(accumulated),
                    user_id="admin",
                    accuracy=score,
                )
        except ValueError as e:
            yield {"event": "error", "data": json.dumps({"content": str(e)}, ensure_ascii=False)}
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"content": f"分析失败: {e}"}, ensure_ascii=False),
            }

    return EventSourceResponse(event_generator())


def _extract_sql_from_llm_response(text: str) -> str | None:
    """从 LLM 回复中提取 SELECT 语句"""
    if not text or not text.strip():
        return None
    text = text.strip()
    # 尝试提取 ```sql ... ``` 代码块
    m = re.search(r"```(?:sql)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if m:
        sql = m.group(1).strip()
        if sql.upper().startswith("SELECT"):
            return sql
    # 尝试找第一行 SELECT
    for line in text.split("\n"):
        line = line.strip()
        if line.upper().startswith("SELECT"):
            return line
    return None


@app.post("/api/v1/chat/nl2sql")
async def chat_nl2sql(request: Nl2SqlRequest):
    """
    自然语言转 SQL 单次查询。
    从 meta_table、meta_column 获取当前库表结构，将自然语言转为 SQL，执行一次并返回结果。
    """
    ds = request.datasource.model_dump()
    ds = _enrich_datasource(ds)
    if not ds:
        raise HTTPException(status_code=400, detail="数据源配置无效")
    host = str(ds.get("host", ""))
    port = int(ds.get("port", 3306))
    database = request.database.strip()
    nl = request.natural_language.strip()
    if not database or not nl:
        raise HTTPException(status_code=400, detail="database 和 natural_language 不能为空")

    schema = get_schema_context(host, port, database)
    if not schema:
        raise HTTPException(
            status_code=400,
            detail="当前库无元数据，请先执行「MySQL元数据采集」任务后再查询",
        )

    prompt = f"""你是一个 SQL 专家。根据以下数据库表结构，将用户的自然语言问题转换为一条 SELECT 查询语句。

【当前库表结构】
{schema}

【用户问题】
{nl}

要求：
1. 仅输出一条 SELECT 语句，不要输出解释、不要输出其他内容
2. 若无法确定表或字段，可合理推断
3. 默认限制返回行数（如 LIMIT 100）避免结果过大
4. 只读查询，禁止 INSERT/UPDATE/DELETE
"""

    def run_nl2sql():
        llm = get_llm()
        resp = llm.invoke([{"role": "user", "content": prompt}])
        content = resp.content if hasattr(resp, "content") else str(resp)
        sql = _extract_sql_from_llm_response(content)
        if not sql:
            return f"无法从模型回复中解析出 SQL。原始回复：\n{content[:500]}"
        db = get_db({**ds, "database": database})
        try:
            result = db.run(sql)
            return result
        except Exception as e:
            return f"SQL 执行失败：{e}\n\n生成的 SQL：\n{sql}"

    try:
        result = await asyncio.to_thread(run_nl2sql)
        return {"content": result}
    except ValueError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"NL2SQL 失败: {str(e)}")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=True,
    )
