# AIDBA

**AI Database Administrator** — an intelligent workbench for natural-language database operations: chat with an LLM-powered agent, run read-only diagnostics, monitor metrics, and analyze SQL performance.

**[简体中文 README](README.zh.md)** · [Features](#features) · [Quick start](#quick-start) · [Configuration](#configuration)

---

## Features

- **AI chat (streaming)** — LangChain SQL Agent with MySQL tools (version, status, processlist, EXPLAIN, indexes, capacity, metrics, connection/session analysis, sensitive metadata, etc.)
- **Workbench** — Split view: conversation + data/charts (tables from Markdown, metric trends)
- **SQL performance** — Deterministic pipeline (schema → `information_schema` → EXPLAIN) + LLM synthesis with score & issue tags; optional persistence
- **Multi-datasource** — Switch instances; credentials from app DB
- **Settings** — Users, models, datasources, scheduled tasks (UI + APIs)
- **i18n** — English / 中文 UI; replies follow user language where configured

---

## Architecture

```
React + TypeScript (Vite, Fluent UI)
              │
              ▼ HTTP / SSE
FastAPI + LangChain (tool-calling SQL agent, streaming)
              │
              ▼
MySQL (app metadata + optional target instances)
```

See [docs/PRODUCT.md](docs/PRODUCT.md) for a deeper product/architecture description (Chinese).

---

## Tech stack

| Layer | Stack |
|--------|--------|
| Frontend | React 18, TypeScript, Vite, Fluent UI, React Router, MSAL (optional), React Markdown |
| Backend | Python 3.10+, FastAPI, LangChain, LangChain Community, PyMySQL, SQLAlchemy |
| AI | OpenAI-compatible API (e.g. DeepSeek); configurable via env / DB models |

---

## Prerequisites

- **Node.js** 18+ (for the UI)
- **Python** 3.10+ (for the API)
- **MySQL** 5.7+ / 8.x for application data and target databases

---

## Quick start

### 1. Database setup

Create database (e.g. `aidba`) and run initialization scripts under [`scripts/`](scripts/) as needed for your deployment — for example:

- `scripts/users.sql` — users / auth
- `scripts/datasource.sql`, `scripts/datasource_type.sql` — datasource registry
- `scripts/config.sql` — LLM & app config tables (if used)
- `scripts/sql_performance_record.sql`, `scripts/sensitive_meta.sql`, `scripts/mysql_metrics.sql`, etc.

Bootstrap admin (if empty), from `app/api`:

```bash
python seed_admin_user.py
```

(Default account is defined in that script — change after first login.)

### 2. Backend API

```bash
cd app/api
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.tpl .env
# Edit .env: MYSQL_URI, DEEPSEEK_API_KEY (or your OpenAI-compatible endpoint), etc.
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Health check: `GET http://127.0.0.1:8000/health`

### 3. Frontend UI

```bash
cd app/ui
npm install
cp .env.tpl .env
# Set VITE_API_ORIGIN to your API (e.g. http://127.0.0.1:8000) if not using the dev proxy
npm run dev
```

Production build (output configured for `app/api/www` in this repo):

```bash
npm run build
```

---

## Configuration

### Backend (`app/api/.env`)

| Variable | Description |
|-----------|-------------|
| `MYSQL_URI` | SQLAlchemy URL, e.g. `mysql+pymysql://user:pass@host:3306/aidba` |
| `DEEPSEEK_API_KEY` | API key for the default LLM provider |
| `DEEPSEEK_MODEL` | Model name (e.g. `deepseek-chat`) |
| `API_HOST` / `API_PORT` | Bind address (optional; uvicorn CLI overrides port) |
| `LLM_PROXY` / `LLM_TIMEOUT` | Optional proxy and timeout |
| `ENCRYPTION_KEY` | Optional Fernet key for encrypting stored datasource passwords |

Copy from [app/api/.env.tpl](app/api/.env.tpl) and **never commit real secrets**.

### Frontend (`app/ui/.env`)

| Variable | Description |
|-----------|-------------|
| `VITE_API_ORIGIN` | API base URL (e.g. `http://127.0.0.1:8000`) |
| `VITE_API_PROXY_TARGET` | Dev-server proxy target if `VITE_API_ORIGIN` is empty |
| `VITE_CHAT_DEMO` | Set to `true` for offline demo chat (optional) |
| `VITE_*` | MSAL / Azure storage keys if you use those features |

Template: [app/ui/.env.tpl](app/ui/.env.tpl)

---

## API highlights

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/chat` | Non-streaming chat |
| `POST /api/v1/chat/stream` | SSE streaming chat (`progress`, content chunks) |
| `POST /api/v1/chat/sql-performance-stream` | SQL performance analysis stream |
| `GET /api/v1/datasources` | List datasources |
| `GET /api/v1/sql-performance-records` | History of SQL performance runs |

Chat body typically includes `messages`, optional `datasource` (`name`, `host`, `port`, `database`), `progress`, `record_performance`. SQL performance stream accepts `sql`, `datasource`, `locale` (`en` | `zh`).

---

## Repository layout

```
aidba/
├── app/
│   ├── api/          # FastAPI backend (LangChain agent, tools, pipelines)
│   └── ui/           # React SPA
├── website/          # Open-source landing site (Vite + React — see website/README.md)
├── docs/             # Product & design notes
├── scripts/          # SQL migrations / seeds
├── LICENSE           # GPL-3.0
├── README.md
└── README.zh.md      # Chinese README
```

---

## Brief intro (中文)

For the full Chinese documentation, see **[README.zh.md](README.zh.md)**. Product details: [docs/PRODUCT.md](docs/PRODUCT.md).

---

## License

This project is licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE).

---

## Contributing

Issues and pull requests are welcome. Please avoid committing `.env` files or real API keys.
