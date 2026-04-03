# AIDBA — marketing site

Static landing page for **AIDBA (AI Database Administrator)** — a separate Vite + React package inside this monorepo. It introduces the product, mirrors the high-level architecture, and links to the main repository and documentation.

**Language:** The site defaults to **English**. Visitors switch **EN | 中文** in the header; the choice is stored in `localStorage` under `aidba-website-locale`.

---

## Product overview

AIDBA is an **intelligent workbench for natural-language MySQL operations**:

| Area | What you get |
|------|----------------|
| **AI chat (SSE)** | LangChain SQL agent with MySQL tools: version, status, process list, `EXPLAIN`, indexes, capacity, metrics, connection/session analysis, sensitive metadata, and more. |
| **Workbench** | Split view: conversation plus data and charts (Markdown tables, metric trends). |
| **SQL performance** | Deterministic pipeline (schema → `information_schema` → `EXPLAIN`) plus LLM synthesis with scoring and issue tags; optional persistence. |
| **Multi-datasource** | Switch instances; credentials live in the application database. |
| **Settings** | Users, **LLM models** (provider URL, keys, and model IDs are configured in the UI and DB — not via provider env vars), datasources, **scheduled tasks** with scripts under `app/api/task_scripts/`, and **execution logs** in the UI. |
| **i18n** | English / 中文 UI; agent and SQL-performance wording can follow the user’s language where configured. |

Deeper product notes (Chinese): [`docs/PRODUCT.md`](../docs/PRODUCT.md).  
Authoritative install and API tables: root [`README.md`](../README.md) and [`README.zh.md`](../README.zh.md).

---

## What lives in `website/`

| Item | Role |
|------|------|
| [`src/App.tsx`](src/App.tsx) | Page layout: hero, Features, Architecture, Tech stack, Quick start, footer. |
| [`src/i18n.ts`](src/i18n.ts) | All visitor-facing copy (EN + 中文), tech stack rows, and meta title/description. |
| [`src/config.ts`](src/config.ts) | `REPO_URL` (GitHub/Gitee) and link helpers. |
| [`package.json`](package.json) | **Independent** dependencies from `app/ui` (separate lockfile). |

The landing page’s information architecture is inspired by [Clawith](https://www.clawith.ai/) (clear sections and navigation). **Product facts** should stay aligned with the root README and `i18n.ts` when you ship changes.

---

## Local development

```bash
cd website
npm install
npm run dev
```

Default dev server: **http://localhost:3010** (see Vite config if the port was customized).

Preview a production build locally:

```bash
npm run build
npm run preview
```

---

## Build output

```bash
npm run build
```

Artifacts are written to **`website/dist/`**. Suitable hosts include **GitHub Pages**, **Nginx**, **CDN / object storage** static hosting, or any static file server.

---

## Configuration

Before publishing:

1. Edit **[`src/config.ts`](src/config.ts)** — set **`REPO_URL`** to your real GitHub or Gitee URL (replace the `YOUR_ORG/aidba` placeholder).
2. Optional: adjust **`DOC_PRODUCT`** if your docs path differs.

Nav links (e.g. “README (中文)”) are built from `REPO_URL`; wrong base URL breaks those links.

---

## Keeping copy up to date

- **Marketing text** lives in **`src/i18n.ts`**. Update both `en` and `zh` objects when you change features or prerequisites.
- **Quick start** on the page is abbreviated. The canonical steps use:
  - [`scripts/01_schema.sql`](../scripts/01_schema.sql)
  - [`scripts/02_seed_data.sql`](../scripts/02_seed_data.sql)  
  See [`scripts/README.md`](../scripts/README.md).
- After major product changes, sync **root `README.md`** / **`README.zh.md`** and this folder’s **`i18n.ts`** so the site does not drift.

---

## Monorepo layout (relevant paths)

```
aidba/
├── app/
│   ├── api/          # FastAPI backend (agent, tools, scheduler, configs)
│   └── ui/           # Main product SPA (Fluent UI)
├── website/          # This landing site (Vite + React)
├── docs/             # Product & design notes
├── scripts/          # Schema + seed SQL
└── README.md
```

---

## License

Same as the main project: **Apache-2.0** — see [`LICENSE`](../LICENSE).

---

## 中文摘要

**AIDBA（AI Database Administrator）** 面向自然语言的 MySQL 智能工作台：流式对话与 LangChain SQL Agent、只读诊断与指标、SQL 性能分析流水线、多数据源、设置中心（用户 / **模型在 Web 配置** / 数据源 / **定时任务与执行记录**）及中英界面。

本目录为 **独立** 的静态介绍站（Vite + React），文案在 `src/i18n.ts`，仓库链接在 `src/config.ts`。开发与构建见上文；详细安装与接口说明以仓库根目录 **README.md / README.zh.md** 为准。
