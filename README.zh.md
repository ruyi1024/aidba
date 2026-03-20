# AIDBA

**AI Database Administrator（AI 数据库管理员）** — 面向自然语言操作数据库的智能工作台：与 LLM 驱动的 Agent 对话、执行只读诊断、查看监控指标、进行 SQL 性能分析。

**[English README](README.md)** · [功能](#功能) · [快速开始](#快速开始) · [配置说明](#配置说明)

---

## 功能

- **AI 对话（流式）** — 基于 LangChain 的 SQL Agent，集成多种 MySQL 工具（版本、状态、processlist、EXPLAIN、索引、容量、指标、连接/会话分析、敏感元数据等）
- **工作台** — 分栏布局：对话区 + 数据/图表区（Markdown 表格解析、指标趋势图等）
- **SQL 性能分析** — 确定性流水线（表结构 → `information_schema` → EXPLAIN）再结合大模型生成结论与 0～10 分评分、问题摘要；支持结果落库
- **多数据源** — 切换不同实例；凭证可由应用数据库管理
- **配置管理** — 用户、模型、数据源、定时任务等（Web 界面 + API）
- **国际化** — 界面支持 English / 中文；在相应配置下，AI 回复可与用户输入语言保持一致

---

## 架构

```
React + TypeScript（Vite、Fluent UI）
              │
              ▼ HTTP / SSE
FastAPI + LangChain（tool-calling SQL Agent，流式输出）
              │
              ▼
MySQL（应用元数据 + 可选的目标数据库实例）
```

更详细的产品与架构说明见 [**docs/PRODUCT.md**](docs/PRODUCT.md)（中文）。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18、TypeScript、Vite、Fluent UI、React Router、MSAL（可选）、React Markdown |
| 后端 | Python 3.10+、FastAPI、LangChain、LangChain Community、PyMySQL、SQLAlchemy |
| AI | OpenAI 兼容 API（如 DeepSeek）；可通过环境变量或数据库中的模型配置 |

---

## 环境要求

- **Node.js** 18+（前端）
- **Python** 3.10+（后端 API）
- **MySQL** 5.7 / 8.x（应用库与目标实例）

---

## 快速开始

### 1. 数据库初始化

创建数据库（例如 `aidba`），并按需执行 [`scripts/`](scripts/) 下的 SQL，例如：

- `scripts/users.sql` — 用户与登录
- `scripts/datasource.sql`、`scripts/datasource_type.sql` — 数据源注册
- `scripts/config.sql` — LLM 与应用配置表（若使用）
- `scripts/sql_performance_record.sql`、`scripts/sensitive_meta.sql`、`scripts/mysql_metrics.sql` 等

若 `users` 表为空，可在 `app/api` 下执行：

```bash
python seed_admin_user.py
```

（默认账号见脚本内说明，**首次登录后请尽快修改密码**。）

### 2. 后端 API

```bash
cd app/api
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.tpl .env
# 编辑 .env：配置 MYSQL_URI、DEEPSEEK_API_KEY（或兼容 OpenAI 的接口与密钥）等
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

健康检查：`GET http://127.0.0.1:8000/health`

### 3. 前端 UI

```bash
cd app/ui
npm install
cp .env.tpl .env
# 若不使用开发代理，请将 VITE_API_ORIGIN 指向 API（如 http://127.0.0.1:8000）
npm run dev
```

生产构建（本仓库中构建产物通常输出到 `app/api/www`）：

```bash
npm run build
```

---

## 配置说明

### 后端（`app/api/.env`）

| 变量 | 说明 |
|------|------|
| `MYSQL_URI` | SQLAlchemy 连接串，如 `mysql+pymysql://user:pass@host:3306/aidba` |
| `DEEPSEEK_API_KEY` | 默认 LLM 服务商 API Key |
| `DEEPSEEK_MODEL` | 模型名（如 `deepseek-chat`） |
| `API_HOST` / `API_PORT` | 绑定地址（可选；实际端口常以 uvicorn 命令为准） |
| `LLM_PROXY` / `LLM_TIMEOUT` | 可选：代理与超时 |
| `ENCRYPTION_KEY` | 可选：Fernet 密钥，用于加密存储数据源密码 |

请从 [app/api/.env.tpl](app/api/.env.tpl) 复制并填写，**切勿将真实密钥提交到 Git**。

### 前端（`app/ui/.env`）

| 变量 | 说明 |
|------|------|
| `VITE_API_ORIGIN` | API 根地址（如 `http://127.0.0.1:8000`） |
| `VITE_API_PROXY_TARGET` | 开发服代理目标；`VITE_API_ORIGIN` 为空时常用 |
| `VITE_CHAT_DEMO` | 设为 `true` 可离线演示聊天（可选） |
| `VITE_*` | 使用 Entra / Azure 存储等功能时的 MSAL、存储账户等配置 |

模板见 [app/ui/.env.tpl](app/ui/.env.tpl)。

---

## 主要 API

| 接口 | 说明 |
|------|------|
| `POST /api/v1/chat` | 非流式对话 |
| `POST /api/v1/chat/stream` | SSE 流式对话（支持 `progress`、内容分片） |
| `POST /api/v1/chat/sql-performance-stream` | SQL 性能分析流式接口 |
| `GET /api/v1/datasources` | 数据源列表 |
| `GET /api/v1/sql-performance-records` | SQL 性能分析历史记录 |

聊天请求体一般包含 `messages`，可选 `datasource`（`name`、`host`、`port`、`database`）、`progress`、`record_performance`。  
SQL 性能流式接口另接受 `sql`、`datasource`、`locale`（`en` | `zh`）。

---

## 仓库结构

```
aidba/
├── app/
│   ├── api/          # FastAPI 后端（LangChain Agent、工具、流水线）
│   └── ui/           # React 单页应用
├── website/          # 开源官网（Vite + React，见 website/README.md）
├── docs/             # 产品与说明文档
├── scripts/          # SQL 初始化与迁移脚本
├── LICENSE           # GPL-3.0
├── README.md         # 英文说明
└── README.zh.md      # 本中文说明
```

---

## 开源协议

本项目基于 **GNU General Public License v3.0** 发布 — 详见 [LICENSE](LICENSE)。

---

## 参与贡献

欢迎提交 Issue 与 Pull Request。请勿提交 `.env` 文件或真实 API 密钥。
