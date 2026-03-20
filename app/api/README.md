# AIDBA 后端 API

基于 LangChain + FastAPI + DeepSeek 的 AI 数据库助手后端服务。

## 目录结构

```
api/
├── config/          # 配置（从 .env 加载）
│   └── settings.py
├── database/        # 数据库连接模块
│   └── connection.py
├── model/           # 模型模块（DeepSeek）
│   └── llm.py
├── prompts/         # 提示词模块
│   └── system.py
├── tools/           # 工具模块（SQL Toolkit）
│   └── sql_tools.py
├── agent/           # Agent 模块
│   └── executor.py
├── main.py          # FastAPI 主应用
├── requirements.txt
├── .env.tpl         # 环境变量模板
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
cd api
pip install -r requirements.txt
```

### 2. 配置环境变量

```bash
cp .env.tpl .env
# 编辑 .env 填入 DEEPSEEK_API_KEY 和 MYSQL_URI
```

### 3. 启动服务

```bash
python main.py
# 或
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. 接口说明

- `POST /api/v1/chat` - 非流式对话
- `POST /api/v1/chat/stream` - SSE 流式对话

请求体：`{ "messages": [{ "role": "user", "content": "查询表结构" }] }`
