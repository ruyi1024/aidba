# AIDBA 智能工作台 - 产品文档

## 一、产品概述

**AIDBA（AI Database Administrator）** 是一款基于大语言模型的 AI 数据库管理员智能工作台，通过自然语言与 AI 进行实时对话，完成数据库查询、性能分析、SQL 优化等 DBA 日常运维工作。

### 核心能力

- **AI 人机交互实时对话**：支持流式输出，即时响应
- **多数据源支持**：可切换不同 MySQL 实例进行分析
- **数据库概览**：一键生成版本、启动时间、连接、性能、容量、库表数量等综合报告
- **活动/等待会话分析**：查询活动会话、等待会话，分析风险（长事务、锁等待、阻塞等）
- **SQL 性能分析流程**：自动识别优化意图，按规范流程执行分析并给出建议
- **丰富的数据库工具**：版本、用户、复制、会话、锁、事务、索引、执行计划、容量、状态等

---

## 二、系统架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        前端 (React + Fluent UI)                   │
│  ┌──────────────┐  ┌──────────────────────────────────────────┐ │
│  │  左侧菜单栏   │  │  主工作区：AI 对话 + 数据展示              │ │
│  │  (可折叠)    │  │  - 聊天区（Markdown 格式化）               │ │
│  │              │  │  - 数据源选择 + 快速提问引导               │ │
│  │  - AI 对话   │  │  - 右侧数据表格（可收缩）                  │ │
│  └──────────────┘  └──────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    后端 (FastAPI + LangChain)                     │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │   Chat API │  │   Agent    │  │   Model    │  │  Database │ │
│  │  (流式/非流式)│  │  (SQL Agent)│  │ (DeepSeek) │  │ (MySQL)  │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
│         │                │                │               │     │
│         └────────────────┴────────────────┴───────────────┘     │
│                              Tools                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 三、前端功能

### 3.1 布局结构

| 区域 | 说明 |
|------|------|
| **左侧菜单栏** | 可折叠，折叠后仅显示图标；包含「AI 对话工作台」入口 |
| **主工作区** | 左侧为 AI 对话区，右侧为数据/状态展示区 |
| **对话区** | 默认 100% 宽屏；当有表格数据时，右侧自动展示数据面板，对话区变窄 |

### 3.2 核心交互

- **数据源选择**：在输入框上方选择数据源（从 `datasource` 获取 name、host、port），执行 SQL 相关功能前必须选择数据源
- **快速提问引导**：数据源选择下方提供快捷按钮，包括：数据库概览、数据库活动会话、数据库等待会话、数据库容量分析、评估SQL性能、查询表结构、数据查询
- **Markdown 格式化**：聊天消息支持 Markdown 渲染（表格、代码块、列表等）
- **右侧数据面板**：当 AI 返回表格数据时自动展示；提供收缩按钮，可收起至右侧边缘；支持多表格解析展示
- **流式输出**：AI 回复采用 SSE 流式返回，实时显示

### 3.3 技术栈

- React 18 + TypeScript
- Fluent UI React Components
- React Router
- React Markdown + remark-gfm
- Vite

---

## 四、后端架构

### 4.1 技术栈

- **框架**：FastAPI
- **AI 框架**：LangChain
- **模型**：DeepSeek（可配置）
- **数据库**：MySQL（通过 SQLAlchemy + PyMySQL）

### 4.2 模块划分

| 模块 | 路径 | 职责 |
|------|------|------|
| **配置** | `config/settings.py` | 从环境变量加载模型、MySQL、API 等配置 |
| **模型** | `model/llm.py` | LLM 封装，DeepSeek 调用 |
| **数据库** | `database/connection.py` | MySQL 连接、请求级数据源切换 |
| **数据源** | `datasource/` | 数据源列表（环境变量或 JSON 配置） |
| **提示词** | `prompts/system.py` | 系统提示词、SQL 性能分析流程定义 |
| **Agent** | `agent/executor.py` | LangChain SQL Agent 封装，流式/非流式执行 |
| **工具** | `tools/` | 各类 MySQL 查询工具 |

### 4.3 API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/` | GET | 服务信息 |
| `/health` | GET | 健康检查 |
| `/api/v1/datasources` | GET | 获取数据源列表 |
| `/api/v1/chat` | POST | 非流式聊天 |
| `/api/v1/chat/stream` | POST | SSE 流式聊天 |

**Chat 请求体**：

```json
{
  "messages": [
    { "role": "user", "content": "查询数据库版本" }
  ],
  "datasource": {
    "name": "默认",
    "host": "127.0.0.1",
    "port": 3306
  }
}
```

执行 SQL 或数据库相关功能时，`datasource` 必填。

---

## 五、环境配置

### 5.1 环境变量（.env）

```env
# DeepSeek 模型
DEEPSEEK_API_KEY=sk-xxx
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_TEMPERATURE=0
DEEPSEEK_MAX_TOKENS=4096

# MySQL（二选一：MYSQL_URI 或拆分配置）
MYSQL_URI=mysql+pymysql://user:password@host:port/database
# 或
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password
MYSQL_DATABASE=aidba

# 数据源（可选，JSON 数组，用于多数据源）
DATASOURCES=[{"name":"生产","host":"192.168.1.1","port":3306}]

# API
API_HOST=0.0.0.0
API_PORT=8000
```

### 5.2 数据源配置

- **环境变量**：`DATASOURCES` 为 JSON 数组，如 `[{"name":"A","host":"x","port":3306}]`
- **配置文件**：`config/datasources.json`，格式同上
- **默认**：使用 `MYSQL_URI` 解析出的 host、port 作为唯一数据源

---

## 六、AI 工具清单

### 6.1 内置 SQL 工具（LangChain）

- `sql_db_list_tables`：列出表
- `sql_db_schema`：获取表结构
- `sql_db_query`：执行 SELECT 查询

### 6.2 扩展 MySQL 工具

| 工具 | 功能 | 对应 SQL |
|------|------|----------|
| `get_mysql_version` | 查询 MySQL 版本 | `SELECT VERSION()` |
| `get_mysql_users` | 查询用户信息 | `SELECT user, host FROM mysql.user` |
| `get_mysql_replication_status` | 复制/同步状态 | `SHOW SLAVE STATUS` |
| `get_mysql_processlist` | 会话/进程/连接 | `SHOW PROCESSLIST` |
| `get_mysql_locks` | 锁信息 | `SHOW ENGINE INNODB STATUS` 等 |
| `get_mysql_transactions` | 事务信息 | `SHOW ENGINE INNODB STATUS` |
| `get_mysql_variable` | 系统变量 | `SHOW VARIABLES` |
| `get_mysql_show_create_table` | 建表语句 | `SHOW CREATE TABLE` |
| `get_mysql_desc_table` | 表结构 | `DESCRIBE table` |
| `get_mysql_explain` | 执行计划 | `EXPLAIN SELECT ...` |
| `get_mysql_show_index` | 索引信息 | `SHOW INDEX FROM table` |
| `get_mysql_table_row_count` | 表行数 | `SELECT COUNT(*) FROM table` |
| `get_mysql_status` | 运行状态 | `SHOW STATUS`（Uptime、Threads_connected 等） |
| `get_mysql_capacity` | 容量与库表数量 | `information_schema` 统计 |
| `get_mysql_active_sessions` | 活动会话 | `processlist WHERE command != 'Sleep'` |
| `get_mysql_waiting_sessions` | 等待会话 | `processlist WHERE command != 'Sleep' AND time > 0` |

---

## 七、任务流程

### 7.1 数据库概览

当用户意图为「数据库概览」「查看数据库概览」「数据库整体情况」时：

1. 调用 `get_mysql_version`、`get_mysql_status`、`get_mysql_processlist`、`get_mysql_capacity`
2. 综合生成报告：版本、启动时间、连接数、性能指标、容量统计、库表数量
3. 以 Markdown 表格形式呈现，右侧面板展示

### 7.2 数据库活动会话

当用户意图为「查看数据库活动会话」「活动进程」「活动连接」时：

1. 调用 `get_mysql_active_sessions`（`processlist WHERE command != 'Sleep'`）
2. 分析会话数量、执行时长、语句类型
3. 评估风险：长事务、锁等待、慢查询堆积等

### 7.3 数据库等待会话

当用户意图为「查看数据库等待会话」「等待进程」「等待连接」时：

1. 调用 `get_mysql_waiting_sessions`（`processlist WHERE command != 'Sleep' AND time > 0`）
2. 分析等待会话数量、执行时长、STATE 状态
3. 评估风险：锁等待、阻塞、慢查询等

### 7.4 数据库容量分析

当用户意图为「数据库容量分析」「容量分析」「查看数据库容量」「库表容量」时：

1. 调用 `get_mysql_capacity` 获取库数量、表数量、各库数据量/索引量/总容量
2. 生成容量分析报告：库表数量、数据分布、容量占比等
3. 以 Markdown 表格形式呈现，右侧面板展示

### 7.5 表结构查询

当用户意图为「查询表结构」「查看表结构」「desc 表」「建表语句」时：

- **必须先获取表名**：若未提供表名，回复「请提供需要查询的表名」，等待用户输入
- 获取表名后调用 `get_mysql_desc_table` 或 `get_mysql_show_create_table`

### 7.6 SQL 性能分析流程

**意图识别**：当用户意图为以下任一时，进入 **SQL 性能分析/优化任务**：

- 评估分析 SQL 性能
- 查看 SQL 性能
- 优化 SQL
- 分析慢查询
- SQL 调优

**执行流程**：

```
用户输入
    │
    ▼
┌─────────────────────────────────────┐
│ 是否包含可识别的 SELECT 语句？       │
└─────────────────────────────────────┘
    │ 否                    │ 是
    ▼                      ▼
回复：「请提供需要分析的    按顺序执行分析：
      SQL 语句」           1. 表结构（desc/show create table）
    等待用户输入           2. 数据量（row_count）
                          3. 执行计划（EXPLAIN）
                          4. 索引（SHOW INDEX）
                          5. 数据分布（可选）
                              │
                              ▼
                        综合优化建议
```

**分析维度**：

| 维度 | 工具 | 说明 |
|------|------|------|
| 表结构 | `get_mysql_desc_table` / `get_mysql_show_create_table` | 字段、类型、键、默认值 |
| 数据量 | `get_mysql_table_row_count` | 表行数 |
| 执行计划 | `get_mysql_explain` | EXPLAIN 结果 |
| 索引 | `get_mysql_show_index` | 索引名、列、唯一性、基数 |
| 数据分布 | `sql_db_query` | 关键字段统计 |

**输出要求**：

基于以上分析，给出**简洁、可执行的优化建议**，包括但不限于：

- 索引建议（添加、删除、调整）
- SQL 改写建议
- 分区建议
- 其他性能优化建议

---

## 八、提示词规则

### 8.1 通用规则

- **回复一律使用中文**：无论用户输入何种语言（包括英文 SQL），所有回复必须使用中文
- 执行 SQL 前先使用 `sql_db_list_tables` 了解表结构
- 使用工具时：按工具返回结果直接回复，简洁呈现，不啰嗦
- 结果以表格或结构化形式返回

### 8.2 安全约束

- **严禁高危操作**：禁止修改数据（INSERT/UPDATE/REPLACE）、删除数据（DELETE/TRUNCATE）、删除库表（DROP DATABASE/DROP TABLE）、结构变更（ALTER TABLE/CREATE TABLE/CREATE INDEX 等 DDL）。仅允许执行只读 SELECT 查询。若用户请求上述操作，必须拒绝并说明原因
- 表名、数据库名等标识符做转义，防止注入

---

## 九、项目结构

```
ai-dba/
├── app/
│   ├── api/                    # 后端
│   │   ├── agent/              # Agent 执行器
│   │   ├── config/             # 配置、数据源 JSON
│   │   ├── database/           # 数据库连接
│   │   ├── datasource/         # 数据源管理
│   │   ├── model/              # LLM 模型
│   │   ├── prompts/            # 提示词
│   │   ├── tools/              # 工具集
│   │   └── main.py             # FastAPI 入口
│   └── ui/                     # 前端
│       └── src/
│           ├── components/     # ChatPanel、DataStatusPanel、AppShell
│           ├── pages/          # Workbench、Files 等
│           ├── services/       # API 调用
│           └── types/
├── docs/
│   └── PRODUCT.md              # 本文档
└── .env                        # 环境变量
```

---

## 十、启动说明

### 10.1 后端

```bash
cd app/api
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
# 配置 .env
python main.py
```

### 10.2 前端

```bash
cd app/ui
npm install
npm run dev
```

### 10.3 依赖说明

- **cryptography**：MySQL `sha256_password` / `caching_sha2_password` 认证需要
- **pymysql**：MySQL 驱动

---

## 十一、版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0 | - | 初始版本：AI 对话工作台、多数据源、SQL 性能分析流程、12+ MySQL 工具 |
| 1.1 | - | 数据库概览、活动会话、等待会话；快速提问引导；表结构查询需表名；严禁高危操作；文档库菜单隐藏；回复一律中文 |
