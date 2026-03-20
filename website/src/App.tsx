import { useState } from 'react'
import { REPO_URL } from './config'
import { TECH_STACK_ROWS, useSiteLocale } from './i18n'

const NAV_IDS = ['features', 'architecture', 'tech', 'quickstart'] as const

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

const CLAWITH = 'https://www.clawith.ai/'

export default function App() {
  const { locale, setLocale, t } = useSiteLocale()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <header className="site-header">
        <div className="header-inner container">
          <a
            href="#"
            className="logo"
            onClick={(e) => {
              e.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <span className="logo-mark">◇</span>
            AIDBA
          </a>
          <nav className={`nav ${menuOpen ? 'nav-open' : ''}`}>
            {NAV_IDS.map((id) => (
              <button
                type="button"
                key={id}
                className="nav-link"
                onClick={() => {
                  scrollToId(id)
                  setMenuOpen(false)
                }}
              >
                {t.nav[id]}
              </button>
            ))}
            <a className="nav-link nav-github" href={REPO_URL} target="_blank" rel="noreferrer">
              {t.nav.github}
            </a>
            <a
              className="nav-link nav-secondary"
              href={`${REPO_URL}/blob/main/README.zh.md`}
              target="_blank"
              rel="noreferrer"
            >
              {t.nav.readmeZh}
            </a>
            <div className="nav-lang" role="group" aria-label={t.switchLang}>
              <button
                type="button"
                className={`lang-btn ${locale === 'en' ? 'lang-btn-active' : ''}`}
                onClick={() => setLocale('en')}
                aria-current={locale === 'en' ? 'true' : undefined}
                aria-label={t.langAriaEn}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-btn ${locale === 'zh' ? 'lang-btn-active' : ''}`}
                onClick={() => setLocale('zh')}
                aria-current={locale === 'zh' ? 'true' : undefined}
                aria-label={t.langAriaZh}
              >
                中文
              </button>
            </div>
          </nav>
          <button
            type="button"
            className="nav-toggle"
            aria-label={t.menuAria}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            ☰
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-glow" aria-hidden />
          <div className="container hero-inner">
            <span className="badge">{t.hero.badge}</span>
            <h1 className="hero-title">
              AIDBA
              <span className="hero-tagline">{t.hero.tagline}</span>
            </h1>
            <p className="hero-desc">{t.hero.desc}</p>
            <div className="hero-actions">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
                {t.hero.ctaGithub}
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => scrollToId('quickstart')}>
                {t.hero.ctaQuick}
              </button>
            </div>
          </div>
        </section>

        <section id="features" className="section-block">
          <div className="container">
            <p className="badge">{t.features.badge}</p>
            <h2 className="section-title">{t.features.title}</h2>
            <p className="section-sub">
              {t.features.introPrefix}
              <a href={CLAWITH} target="_blank" rel="noreferrer">
                Clawith
              </a>
              {t.features.introSuffix}
            </p>
            <div className="grid-cards">
              {t.features.cards.map((card) => (
                <div className="card" key={card.title}>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="architecture" className="section-block alt">
          <div className="container">
            <p className="badge">{t.architecture.badge}</p>
            <h2 className="section-title">{t.architecture.title}</h2>
            <p className="section-sub">
              {t.architecture.introBefore}
              <a href={`${REPO_URL}/blob/main/docs/PRODUCT.md`} target="_blank" rel="noreferrer">
                docs/PRODUCT.md
              </a>
              {t.architecture.introAfter}
            </p>
            <pre className="arch-diagram">{t.architecture.diagram}</pre>
          </div>
        </section>

        <section id="tech" className="section-block">
          <div className="container">
            <p className="badge">{t.tech.badge}</p>
            <h2 className="section-title">{t.tech.title}</h2>
            <p className="section-sub">
              {t.tech.introPrefix}
              <a href={CLAWITH} target="_blank" rel="noreferrer">
                Clawith
              </a>
              {t.tech.introSuffix}
            </p>
            <table className="table-stack">
              <thead>
                <tr>
                  <th>{t.tech.colLayer}</th>
                  <th>{t.tech.colStack}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>{t.tech.rowFrontend}</strong>
                  </td>
                  <td>{TECH_STACK_ROWS[0].stack}</td>
                </tr>
                <tr>
                  <td>
                    <strong>{t.tech.rowBackend}</strong>
                  </td>
                  <td>{TECH_STACK_ROWS[1].stack}</td>
                </tr>
                <tr>
                  <td>
                    <strong>{t.tech.rowAi}</strong>
                  </td>
                  <td>{TECH_STACK_ROWS[2].stack}</td>
                </tr>
              </tbody>
            </table>
            <p style={{ marginTop: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {t.tech.prerequisitesLine}
            </p>
          </div>
        </section>

        <section id="quickstart" className="section-block alt">
          <div className="container">
            <p className="badge">{t.quickstart.badge}</p>
            <h2 className="section-title">{t.quickstart.title}</h2>
            <p className="section-sub">{t.quickstart.intro}</p>
            <ol className="steps">
              <li>
                <h3>{t.quickstart.stepDb}</h3>
                <p>{t.quickstart.stepDbDesc}</p>
                <pre>{`cd app/api
python seed_admin_user.py`}</pre>
              </li>
              <li>
                <h3>{t.quickstart.stepApi}</h3>
                <pre>{`cd app/api
python -m venv venv
# activate venv
pip install -r requirements.txt
cp .env.tpl .env
# MYSQL_URI, DEEPSEEK_API_KEY, …
uvicorn main:app --host 0.0.0.0 --port 8000 --reload`}</pre>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                  {t.quickstart.health} <code>GET /health</code>
                </p>
              </li>
              <li>
                <h3>{t.quickstart.stepFe}</h3>
                <pre>{`cd app/ui
npm install
cp .env.tpl .env
# VITE_API_ORIGIN=http://127.0.0.1:8000
npm run dev`}</pre>
              </li>
            </ol>
            <div style={{ marginTop: '2rem' }}>
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
                {t.quickstart.fullReadme}
              </a>
            </div>
          </div>
        </section>

        <section className="section-block cta-final">
          <div className="container" style={{ textAlign: 'center' }}>
            <h2 className="section-title">{t.cta.title}</h2>
            <p className="section-sub" style={{ margin: '0 auto 1.5rem' }}>
              {t.cta.body}
            </p>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
              {t.cta.star}
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>AIDBA</strong>
            <span className="footer-muted">{t.footer.tagline}</span>
          </div>
          <div className="footer-links">
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={`${REPO_URL}/blob/main/README.zh.md`} target="_blank" rel="noreferrer">
              {t.footer.readmeZh}
            </a>
            <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
              {t.footer.license}
            </a>
          </div>
        </div>
      </footer>

      <style>{`
        .site-header {
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(10, 14, 20, 0.85);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
        }
        .header-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.85rem 1.5rem;
          max-width: var(--max);
          margin: 0 auto;
        }
        .logo {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 800;
          font-size: 1.15rem;
          color: var(--text);
          letter-spacing: -0.03em;
        }
        .logo:hover { color: var(--accent); }
        .logo-mark {
          color: var(--accent);
          font-size: 1.1rem;
        }
        .nav {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          flex-wrap: wrap;
          justify-content: flex-end;
        }
        .nav-link {
          background: none;
          border: none;
          color: var(--text-muted);
          font: inherit;
          font-size: 0.9rem;
          padding: 0.5rem 0.75rem;
          cursor: pointer;
          border-radius: 8px;
        }
        .nav-link:hover { color: var(--text); background: rgba(255,255,255,0.06); }
        a.nav-link { display: inline-block; }
        .nav-github { color: var(--accent) !important; font-weight: 600; }
        .nav-lang {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--border);
          border-radius: 999px;
          overflow: hidden;
          margin-left: 0.35rem;
        }
        .lang-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          font: inherit;
          font-size: 0.75rem;
          font-weight: 600;
          padding: 0.35rem 0.65rem;
          cursor: pointer;
        }
        .lang-btn:hover { color: var(--text); background: rgba(255,255,255,0.06); }
        .lang-btn-active {
          background: var(--accent-dim) !important;
          color: var(--accent) !important;
        }
        .nav-toggle {
          display: none;
          background: none;
          border: 1px solid var(--border);
          color: var(--text);
          padding: 0.4rem 0.75rem;
          border-radius: 8px;
          font-size: 1.25rem;
          cursor: pointer;
        }
        @media (max-width: 860px) {
          .nav-toggle { display: block; }
          .nav {
            display: none;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            flex-direction: column;
            align-items: stretch;
            padding: 1rem;
            background: var(--bg-elevated);
            border-bottom: 1px solid var(--border);
            gap: 0;
          }
          .nav-open { display: flex; }
          .nav-link {
            padding: 0.75rem 1rem;
            border-radius: 8px;
          }
          .nav-lang {
            margin: 0.5rem 1rem 0;
            align-self: flex-start;
          }
          .header-inner { position: relative; flex-wrap: wrap; }
        }
        .hero {
          position: relative;
          padding: 5rem 1.5rem 4.5rem;
          overflow: hidden;
        }
        .hero-glow {
          position: absolute;
          top: -40%;
          left: 50%;
          transform: translateX(-50%);
          width: 120%;
          height: 80%;
          background: radial-gradient(ellipse at center, rgba(45, 212, 191, 0.12) 0%, transparent 55%);
          pointer-events: none;
        }
        .hero-inner { position: relative; max-width: 720px; }
        .hero-title {
          font-size: clamp(2.5rem, 8vw, 3.75rem);
          font-weight: 800;
          letter-spacing: -0.04em;
          margin: 0 0 0.75rem;
          line-height: 1.1;
        }
        .hero-tagline {
          display: block;
          font-size: clamp(1rem, 3vw, 1.35rem);
          font-weight: 500;
          color: var(--accent);
          letter-spacing: -0.02em;
          margin-top: 0.35rem;
        }
        .hero-desc {
          font-size: 1.125rem;
          color: var(--text-muted);
          margin: 0 0 1.75rem;
          max-width: 640px;
        }
        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .cta-final {
          background: linear-gradient(180deg, var(--bg-elevated) 0%, var(--bg) 100%);
        }
        .site-footer {
          padding: 2rem 1.5rem;
          border-top: 1px solid var(--border);
          font-size: 0.9rem;
        }
        .footer-inner {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }
        .footer-muted { color: var(--text-muted); font-weight: 400; }
        .footer-links {
          display: flex;
          gap: 1.25rem;
        }
      `}</style>
    </>
  )
}
