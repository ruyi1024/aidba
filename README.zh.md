# AIDBA

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Node](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)

**AI Database Administrator（AI 数据库管理员）** — 面向 **自然语言 MySQL 运维** 的智能工作台：流式对话与工具化 SQL Agent、只读诊断、指标与连接分析，以及结构化的 **SQL 性能评估** 流水线。

**[English README](README.md)** · [项目概览](#项目概览) · [功能特性](#功能特性) · [快速开始](#快速开始) · [配置说明](#配置说明) · [API 摘要](#api-摘要)

---

## 项目概览

AIDBA 采用 **React** 单页应用 + **FastAPI + LangChain** 后端 + **MySQL** 存储应用元数据，并可对接同一套或其它实例作为查询目标。大模型的 **访问地址、API Key、模型名** 均在 Web **「配置 → 模型」** 中维护并写入数据库，**不再通过各厂商独立环境变量** 配置。内置调度器支持 **Cron / 固定间隔** 任务（如指标采集），并在界面中提供 **执行记录** 查看。

更深入的产品说明见 [**docs/PRODUCT.md**](docs/PRODUCT.md)（中文）。

---

## 功能特性

| | |
|--|--|
| **AI 对话（流式）** | LangChain SQL Agent，集成版本/状态/processlist/`EXPLAIN`/索引/容量/指标/连接与会话/元数据等工具。 |
| **工作台** | 分栏：对话区 + 数据与图表（Markdown 表格解析、指标趋势等）。 |
| **SQL 性能分析** | 确定性链路：表结构 → `information_schema` → `EXPLAIN`，再结合大模型输出评分与问题标签；支持结果落库。 |
| **多数据源** | 实例切换；凭证存于应用库（可通过 `ENCRYPTION_KEY` 选用 **Fernet** 加密存储）。 |
| **配置中心** | 用户、**邮箱（SMTP）**、**大模型与各场景默认模型**、数据源、**定时任务**（脚本目录 `app/api/task_scripts/`）及 **执行日志**。 |
| **国际化** | 界面 English / 中文；在相应配置下，Agent 与 SQL 性能相关输出可对齐用户语言。 |

---

## 架构

```
React + TypeScript（Vite、Fluent UI）
              │
              ▼  HTTP / SSE
FastAPI + LangChain（Tool-calling SQL Agent，流式输出）
              │
              ▼
MySQL（应用库 + 可选目标实例）
```

---

## 技术栈

| 层级 | 技术 |
|--------|----------------|
| **前端** | React 18、TypeScript、Vite、Fluent UI、React Router、MSAL（可选）、React Markdown |
| **后端** | Python 3.10+、FastAPI、LangChain、LangChain Community、PyMySQL、SQLAlchemy |
| **AI** | OpenAI 兼容 HTTP API；**密钥与模型** 在 **配置 → 模型** 与数据库中维护；`.env` 仅可选公共调参（温度、`max_tokens`、代理、超时等） |

---

## 环境要求

- **Node.js** 18+
- **Python** 3.10+
- **MySQL** 5.7+ / 8.x（应用库及/或纳管实例）

---

## 快速开始

### 1. 数据库

创建数据库（如 `aidba`），**按顺序** 执行：

1. [`scripts/01_schema.sql`](scripts/01_schema.sql) — 表结构  
2. [`scripts/02_seed_data.sql`](scripts/02_seed_data.sql) — 种子数据（数据源类型、LLM 占位、`system_config` 等）

说明见 [`scripts/README.md`](scripts/README.md)。`scripts/` 下旧版单表脚本仅为跳转提示，请以以上两个文件为准。

若 `users` 表为空，在 `app/api` 下执行：

```bash
python seed_admin_user.py
```

> 默认账号见脚本内注释，**首次登录后请立即修改密码。**

### 2. 后端 API

```bash
cd app/api
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.tpl .env
# 编辑 .env（如 MYSQL_URI）；在「配置 → 模型」中添加供应商，并在场景默认中为工作台与 SQL 性能分析各选模型。
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

健康检查：`GET http://127.0.0.1:8000/health`

### 3. 前端 UI

```bash
cd app/ui
npm install
cp .env.tpl .env
# 不使用开发代理时，将 VITE_API_ORIGIN 指向 API，如 http://127.0.0.1:8000
npm run dev
```

生产构建（本仓库默认输出到 `app/api/www`）：

```bash
npm run build
```

---

## 配置说明

### 后端 — `app/api/.env`

| 变量 | 说明 |
|----------|---------|
| `MYSQL_URI` | SQLAlchemy 连接串，如 `mysql+pymysql://user:pass@host:3306/aidba` |
| `API_HOST` / `API_PORT` | 绑定地址（可选；实际端口以启动命令为准） |
| `LLM_TEMPERATURE` / `LLM_MAX_TOKENS` | 可选：全部对话模型的默认参数 |
| `LLM_PROXY` / `LLM_TIMEOUT` | 可选：访问大模型 HTTP 的代理与超时 |
| `ENCRYPTION_KEY` | 可选：Fernet 密钥，用于加密存储数据源密码 |

模板：[app/api/.env.tpl](app/api/.env.tpl)。**勿将含真实密钥的 `.env` 提交到 Git。**

### 前端 — `app/ui/.env`

| 变量 | 说明 |
|----------|---------|
| `VITE_API_ORIGIN` | API 根地址（如 `http://127.0.0.1:8000`） |
| `VITE_API_PROXY_TARGET` | 开发服代理目标；`VITE_API_ORIGIN` 为空时常用 |
| `VITE_CHAT_DEMO` | 设为 `true` 可离线演示聊天（可选） |
| `VITE_*` | 启用 Entra / Azure 存储等时的 MSAL 与存储配置 |

模板：[app/ui/.env.tpl](app/ui/.env.tpl)

---

## API 摘要

| 方法与路径 | 说明 |
|---------------|-------------|
| `POST /api/v1/chat` | 非流式对话 |
| `POST /api/v1/chat/stream` | SSE 流式（`progress`、内容分片） |
| `POST /api/v1/chat/sql-performance-stream` | SQL 性能分析流式接口 |
| `GET /api/v1/datasources` | 数据源列表 |
| `GET /api/v1/sql-performance-records` | SQL 性能分析历史 |

聊天请求体通常含 `messages`，可选 `datasource`（`name`、`host`、`port`、`database`）、`progress`、`record_performance`。  
SQL 性能流式接口另接受 `sql`、`datasource`、`locale`（`en` \| `zh`）。

---

## 仓库结构

```
aidba/
├── app/
│   ├── api/                 # FastAPI：Agent、工具、调度、配置接口
│   └── ui/                  # 主产品 SPA
├── website/                 # 开源介绍站（Vite + React），见 website/README.md
├── docs/                    # 产品与方案说明
├── scripts/                 # 01_schema.sql、02_seed_data.sql 等
├── LICENSE                  # Apache-2.0
├── README.md                # 英文说明
└── README.zh.md             # 本文件
```

---

## 文档索引

| 资源 | 说明 |
|----------|-------------|
| [README.md](README.md) | 英文 README |
| [docs/PRODUCT.md](docs/PRODUCT.md) | 产品与架构详述（中文） |
| [website/README.md](website/README.md) | 官网静态站说明 |
| [scripts/README.md](scripts/README.md) | 数据库初始化脚本 |

---

## 安全建议

- 不要将 `.env` 或生产环境 API 密钥提交到版本库。
- 共用或生产环境建议配置 `ENCRYPTION_KEY` 保护数据源密码。
- 对外暴露 API 前，请结合贵司规范评估工具能力与数据源权限。

---

## 开源协议

本项目基于 [**Apache License 2.0**](LICENSE) 发布。

---

## 参与贡献

欢迎 Issue 与 Pull Request。请避免提交敏感配置；修改范围尽量聚焦，并遵循已有代码风格。
