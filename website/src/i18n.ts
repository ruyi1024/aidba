import { useCallback, useEffect, useState } from 'react'

export type SiteLocale = 'en' | 'zh'

const STORAGE_KEY = 'aidba-website-locale'

export function getInitialLocale(): SiteLocale {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    if (s === 'zh' || s === 'en') return s
  } catch {
    /* ignore */
  }
  return 'en'
}

export type SiteCopy = {
  meta: { title: string; description: string }
  switchLang: string
  langAriaEn: string
  langAriaZh: string
  menuAria: string
  nav: { features: string; architecture: string; tech: string; quickstart: string; github: string; readmeZh: string }
  hero: {
    badge: string
    tagline: string
    desc: string
    ctaGithub: string
    ctaQuick: string
  }
  features: {
    badge: string
    title: string
    introPrefix: string
    introSuffix: string
    cards: { title: string; body: string }[]
  }
  architecture: {
    badge: string
    title: string
    introBefore: string
    introAfter: string
    diagram: string
  }
  tech: {
    badge: string
    title: string
    introPrefix: string
    introSuffix: string
    colLayer: string
    colStack: string
    rowFrontend: string
    rowBackend: string
    rowAi: string
    prerequisitesLine: string
  }
  quickstart: {
    badge: string
    title: string
    intro: string
    stepDb: string
    stepDbDesc: string
    stepApi: string
    stepFe: string
    health: string
    fullReadme: string
  }
  cta: { title: string; body: string; star: string }
  footer: { tagline: string; readmeZh: string; license: string }
}

export const COPY: Record<SiteLocale, SiteCopy> = {
  en: {
    meta: {
      title: 'AIDBA — AI Database Administrator',
      description:
        'AIDBA — natural-language MySQL ops, LangChain SQL agent, SQL performance analysis, open source.',
    },
    switchLang: 'Language',
    langAriaEn: 'Switch to English',
    langAriaZh: '切换到中文',
    menuAria: 'Menu',
    nav: {
      features: 'Features',
      architecture: 'Architecture',
      tech: 'Tech Stack',
      quickstart: 'Quick Start',
      github: 'GitHub',
      readmeZh: 'README (中文)',
    },
    hero: {
      badge: 'Open Source · Apache-2.0',
      tagline: 'AI Database Administrator',
      desc:
        'An intelligent workbench for natural-language MySQL operations — stream chat with a LangChain SQL agent, read-only diagnostics, metrics & connection analysis, and a dedicated SQL performance pipeline with scoring and issue tags.',
      ctaGithub: 'View on GitHub →',
      ctaQuick: 'Quick Start',
    },
    features: {
      badge: 'Capabilities',
      title: 'Not just a chatbot — a DBA copilot',
      introPrefix: 'Inspired by modern agent platforms like ',
      introSuffix:
        ' for clear information architecture — AIDBA focuses on database reliability, observability, and safe read-only workflows.',
      cards: [
        {
          title: '⚡ AI chat (streaming)',
          body:
            'LangChain SQL Agent with MySQL tools: version, status, processlist, EXPLAIN, indexes, capacity, metrics, connection/session analysis, sensitive metadata, and more.',
        },
        {
          title: '📊 Workbench',
          body:
            'Split view: conversation plus data & charts — Markdown tables, metric trends, and connection histograms side by side.',
        },
        {
          title: '🔍 SQL performance',
          body:
            'Deterministic pipeline: schema → information_schema → EXPLAIN, then LLM synthesis with 0–10 score and machine-readable issue tags; optional persistence.',
        },
        {
          title: '🗄️ Multi-datasource',
          body: 'Switch instances; credentials managed via the application database.',
        },
        {
          title: '⚙️ Settings & tasks',
          body: 'Users, LLM models, datasources, and cron/interval tasks — UI and REST APIs.',
        },
        {
          title: '🌐 i18n',
          body:
            'English / 中文 UI; agent and SQL-performance responses can align with user language when configured.',
        },
      ],
    },
    architecture: {
      badge: 'Architecture',
      title: 'Simple, production-shaped stack',
      introBefore: 'React SPA front end, FastAPI + LangChain backend, MySQL for metadata and targets. See ',
      introAfter: ' (Chinese) for product depth.',
      diagram: `React + TypeScript (Vite, Fluent UI)
              │
              ▼ HTTP / SSE
FastAPI + LangChain (tool-calling SQL agent, streaming)
              │
              ▼
MySQL (app metadata + optional target instances)`,
    },
    tech: {
      badge: 'Tech Stack',
      title: 'Built with tools you already know',
      introPrefix: 'Comparable modern posture to stacks described on ',
      introSuffix: ' (React, Vite, TypeScript, FastAPI) — optimized for DBA workflows instead of generic agents.',
      colLayer: 'Layer',
      colStack: 'Stack',
      rowFrontend: 'Frontend',
      rowBackend: 'Backend',
      rowAi: 'AI',
      prerequisitesLine: 'Prerequisites: Node.js 18+, Python 3.10+, MySQL 5.7+ / 8.x',
    },
    quickstart: {
      badge: 'Quick Start',
      title: 'Up and running in minutes',
      intro:
        'Clone the repo, initialize MySQL scripts under scripts/, configure .env, then start API and UI. Replace YOUR_ORG/aidba in website/src/config.ts with your real GitHub path.',
      stepDb: 'Database',
      stepDbDesc:
        'Create DB (e.g. aidba), run SQL from scripts/ (users, datasource, config, sql_performance_record, mysql_metrics, …).',
      stepApi: 'Backend',
      stepFe: 'Frontend',
      health: 'Health:',
      fullReadme: 'Full README on GitHub →',
    },
    cta: {
      title: 'Built for DBAs who ship',
      body: 'Open source under Apache-2.0. Star the repo, open issues, and extend tools for your organization.',
      star: 'Star on GitHub',
    },
    footer: {
      tagline: ' · AI Database Administrator',
      readmeZh: 'README (ZH)',
      license: 'Apache-2.0',
    },
  },
  zh: {
    meta: {
      title: 'AIDBA — AI 数据库管理员',
      description:
        'AIDBA — 自然语言 MySQL 运维、LangChain SQL Agent、SQL 性能分析，开源智能工作台。',
    },
    switchLang: '语言',
    langAriaEn: '切换到 English',
    langAriaZh: '切换到中文',
    menuAria: '菜单',
    nav: {
      features: '功能',
      architecture: '架构',
      tech: '技术栈',
      quickstart: '快速开始',
      github: 'GitHub',
      readmeZh: '中文 README',
    },
    hero: {
      badge: '开源 · Apache-2.0',
      tagline: 'AI Database Administrator（AI 数据库管理员）',
      desc:
        '面向自然语言 MySQL 场景的智能工作台：流式对话与 LangChain SQL Agent、只读诊断、指标与连接分析，以及专用的 SQL 性能流水线（打分与问题标签，可持久化）。',
      ctaGithub: '在 GitHub 上查看 →',
      ctaQuick: '快速开始',
    },
    features: {
      badge: '能力',
      title: '不仅是聊天机器人 —— 更是 DBA 副驾驶',
      introPrefix: '信息架构参考 ',
      introSuffix:
        ' 等现代产品对「功能 / 架构 / 技术栈 / 快速开始」的分区方式；AIDBA 聚焦数据库可靠性、可观测性与安全的只读工作流。',
      cards: [
        {
          title: '⚡ AI 对话（流式）',
          body:
            'LangChain SQL Agent + 多种 MySQL 工具：版本、状态、processlist、EXPLAIN、索引、容量、指标、连接/会话分析、敏感元数据等。',
        },
        {
          title: '📊 工作台',
          body: '分栏布局：对话与数据/图表同屏，支持 Markdown 表格、指标趋势图、连接柱状图等。',
        },
        {
          title: '🔍 SQL 性能分析',
          body:
            '确定性流水线：表结构与 information_schema → EXPLAIN，再由大模型综合结论、0～10 分与机器可读问题标签；可选落库。',
        },
        {
          title: '🗄️ 多数据源',
          body: '切换不同实例；连接信息由应用数据库统一管理。',
        },
        {
          title: '⚙️ 配置与任务',
          body: '用户、大模型、数据源与 Cron/间隔任务等，提供 Web 界面与 REST API。',
        },
        {
          title: '🌐 国际化',
          body: '界面支持 English / 中文；在相应配置下，Agent 与 SQL 性能分析回复可与用户语言对齐。',
        },
      ],
    },
    architecture: {
      badge: '架构',
      title: '简洁、贴近生产的分层',
      introBefore: 'React 单页前端，FastAPI + LangChain 后端，MySQL 承载元数据与目标实例。产品细节见 ',
      introAfter: '（中文）。',
      diagram: `React + TypeScript（Vite、Fluent UI）
              │
              ▼ HTTP / SSE
FastAPI + LangChain（tool-calling SQL Agent，流式）
              │
              ▼
MySQL（应用元数据 + 可选目标实例）`,
    },
    tech: {
      badge: '技术栈',
      title: '常见技术选型，开箱聚焦 DBA 场景',
      introPrefix: '与 ',
      introSuffix:
        ' 公开的现代化栈（React、Vite、TypeScript、FastAPI）同类技术气质；功能上为数据库运维定制，而非通用 Agent 沙箱。',
      colLayer: '层级',
      colStack: '技术',
      rowFrontend: '前端',
      rowBackend: '后端',
      rowAi: 'AI',
      prerequisitesLine: '环境要求：Node.js 18+、Python 3.10+、MySQL 5.7+ / 8.x',
    },
    quickstart: {
      badge: '快速开始',
      title: '数分钟内跑起来',
      intro:
        '克隆仓库，在 scripts/ 下执行初始化 SQL，配置 .env 后启动 API 与 UI。别忘了将 website/src/config.ts 中的 GitHub 地址改为你的真实仓库。',
      stepDb: '数据库',
      stepDbDesc: '创建库（如 aidba），执行 scripts/ 下脚本（users、datasource、config、sql_performance_record、mysql_metrics 等）。',
      stepApi: '后端 API',
      stepFe: '前端 UI',
      health: '健康检查：',
      fullReadme: '完整说明见 GitHub README →',
    },
    cta: {
      title: '为能落地的 DBA 而设计',
      body: 'Apache-2.0 开源。欢迎 Star、提 Issue，并按组织需求扩展工具。',
      star: '在 GitHub 上 Star',
    },
    footer: {
      tagline: ' · AI 数据库管理员',
      readmeZh: '中文 README',
      license: 'Apache-2.0',
    },
  },
}

/** 技术栈表格第三列内容（中英一致，技术名词不翻译） */
export const TECH_STACK_ROWS = [
  {
    stack:
      'React 18, TypeScript, Vite, Fluent UI, React Router, MSAL (optional), React Markdown',
  },
  {
    stack: 'Python 3.10+, FastAPI, LangChain, LangChain Community, PyMySQL, SQLAlchemy',
  },
  {
    stack: 'OpenAI-compatible APIs (e.g. DeepSeek) — env or DB-driven model config',
  },
] as const

export function useSiteLocale() {
  const [locale, setLocaleState] = useState<SiteLocale>(() => getInitialLocale())

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
    const m = COPY[locale].meta
    document.title = m.title
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', m.description)
  }, [locale])

  const setLocale = useCallback((l: SiteLocale) => {
    setLocaleState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* ignore */
    }
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'
  }, [])

  return { locale, setLocale, t: COPY[locale] }
}
