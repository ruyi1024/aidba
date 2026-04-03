# AIDBA

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Node](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)

**AI Database Administrator** — a workbench for **natural-language MySQL operations**: streaming chat with a tool-aware SQL agent, read-only diagnostics, metrics views, and a structured SQL performance analysis pipeline.

**[简体中文](README.zh.md)** · [Overview](#overview) · [Features](#features) · [Quick Start](#quick-start) · [Configuration](#configuration) · [API](#api-highlights)

---

## Overview

AIDBA combines a **React** SPA, a **FastAPI + LangChain** backend, and **MySQL** for application metadata and (optionally) the same or other instances as query targets. LLM **provider URLs, API keys, and model IDs** are configured in the web UI (**Settings → Models**) and stored in the database—not in provider-specific `.env` variables. The API scheduler can run **cron / interval** jobs (e.g. metric collection) with **execution history** in the UI.

For a longer product write-up (Chinese), see [**docs/PRODUCT.md**](docs/PRODUCT.md).

---

## Features

| | |
|--|--|
| **AI chat (SSE)** | LangChain SQL agent with MySQL tools: version, status, process list, `EXPLAIN`, indexes, capacity, metrics, connection/session analysis, sensitive metadata, and more. |
| **Workbench** | Split layout: conversation plus extracted tables and charts (Markdown, metric trends). |
| **SQL performance** | Deterministic pipeline: schema → `information_schema` → `EXPLAIN`, then LLM synthesis with scoring and issue tags; optional persistence. |
| **Multi-datasource** | Switch instances; credentials managed in the app database (optional **Fernet** encryption via `ENCRYPTION_KEY`). |
| **Settings** | Users, **email (SMTP)**, **LLM models & per-scenario defaults**, datasources, **scheduled tasks** (scripts under `app/api/task_scripts/`) **with execution logs**. |
| **i18n** | English / 中文 UI; agent and SQL-performance copy can follow the configured locale. |

---

## Architecture

```
React + TypeScript (Vite, Fluent UI)
              │
              ▼  HTTP / SSE
FastAPI + LangChain (tool-calling SQL agent, streaming)
              │
              ▼
MySQL (application schema + optional target instances)
```

---

## Tech stack

| Layer | Technologies |
|--------|----------------|
| **Frontend** | React 18, TypeScript, Vite, Fluent UI, React Router, MSAL (optional), React Markdown |
| **Backend** | Python 3.10+, FastAPI, LangChain, LangChain Community, PyMySQL, SQLAlchemy |
| **AI** | OpenAI-compatible HTTP APIs; **credentials and models** → **Settings → Models** + DB; `.env` only optional tuning (`LLM_TEMPERATURE`, `LLM_MAX_TOKENS`, proxy, timeout, etc.) |

---

## Prerequisites

- **Node.js** 18+
- **Python** 3.10+
- **MySQL** 5.7+ / 8.x (application database and/or monitored targets)

---

## Quick start

### 1. Database

Create a database (e.g. `aidba`) and execute **in order**:

1. [`scripts/01_schema.sql`](scripts/01_schema.sql) — DDL  
2. [`scripts/02_seed_data.sql`](scripts/02_seed_data.sql) — seed data (datasource types, LLM placeholders, `system_config`, etc.)

Details: [`scripts/README.md`](scripts/README.md). Legacy single-table files under `scripts/` are stubs pointing at these two.

Bootstrap the first admin if `users` is empty (`app/api`):

```bash
python seed_admin_user.py
```

> Default credentials are defined in that script — **change the password after first login.**

### 2. Backend API

```bash
cd app/api
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.tpl .env
# Edit .env (e.g. MYSQL_URI). Add LLM providers under Settings → Models; set scenario default models for Workbench and SQL performance.
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Health check: `GET http://127.0.0.1:8000/health`

### 3. Frontend UI

```bash
cd app/ui
npm install
cp .env.tpl .env
# Set VITE_API_ORIGIN (e.g. http://127.0.0.1:8000) if you are not using the dev proxy
npm run dev
```

Production build (this repo targets `app/api/www`):

```bash
npm run build
```

---

## Configuration

### Backend — `app/api/.env`

| Variable | Purpose |
|----------|---------|
| `MYSQL_URI` | SQLAlchemy URL, e.g. `mysql+pymysql://user:pass@host:3306/aidba` |
| `API_HOST` / `API_PORT` | Bind address (optional; CLI may override port) |
| `LLM_TEMPERATURE` / `LLM_MAX_TOKENS` | Optional defaults for chat models |
| `LLM_PROXY` / `LLM_TIMEOUT` | Optional outbound proxy and timeout for LLM HTTP |
| `ENCRYPTION_KEY` | Optional Fernet key for encrypted datasource passwords |

Template: [`app/api/.env.tpl`](app/api/.env.tpl) — **do not commit secrets.**

### Frontend — `app/ui/.env`

| Variable | Purpose |
|----------|---------|
| `VITE_API_ORIGIN` | API origin (e.g. `http://127.0.0.1:8000`) |
| `VITE_API_PROXY_TARGET` | Vite dev proxy target when `VITE_API_ORIGIN` is empty |
| `VITE_CHAT_DEMO` | `true` for offline chat demo (optional) |
| `VITE_*` | MSAL / Azure storage when those integrations are enabled |

Template: [`app/ui/.env.tpl`](app/ui/.env.tpl)

---

## API highlights

| Method & path | Description |
|---------------|-------------|
| `POST /api/v1/chat` | Non-streaming chat |
| `POST /api/v1/chat/stream` | SSE streaming (`progress`, content chunks) |
| `POST /api/v1/chat/sql-performance-stream` | SQL performance analysis stream |
| `GET /api/v1/datasources` | List configured datasources |
| `GET /api/v1/sql-performance-records` | SQL performance run history |

Typical chat JSON: `messages`, optional `datasource` (`name`, `host`, `port`, `database`), `progress`, `record_performance`.  
SQL performance stream: `sql`, `datasource`, `locale` (`en` \| `zh`).

---

## Repository layout

```
aidba/
├── app/
│   ├── api/                 # FastAPI: agent, tools, scheduler, config APIs
│   └── ui/                  # Main product SPA
├── website/                 # Marketing site (Vite + React) — see website/README.md
├── docs/                    # Product & design notes
├── scripts/                 # 01_schema.sql, 02_seed_data.sql, …
├── LICENSE                  # Apache-2.0
├── README.md                # This file
└── README.zh.md             # Chinese README
```

---

## Documentation

| Resource | Description |
|----------|-------------|
| [README.zh.md](README.zh.md) | Chinese README |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Extended product / architecture (ZH) |
| [website/README.md](website/README.md) | Open-source landing site |
| [scripts/README.md](scripts/README.md) | Database init scripts |

---

## Security

- Never commit `.env` files or production API keys.
- Use `ENCRYPTION_KEY` when storing datasource passwords in shared environments.
- Review tool permissions and datasource access for your org before exposing the API.

---

## License

This project is licensed under the [**Apache License 2.0**](LICENSE).

---

## Contributing

Issues and pull requests are welcome. Please keep commits free of credentials and follow the existing code style in touched files.
