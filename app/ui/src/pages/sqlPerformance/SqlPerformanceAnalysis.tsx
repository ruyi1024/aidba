import {
  Button,
  Dropdown,
  makeStyles,
  Option,
  Spinner,
  Textarea,
  tokens,
} from '@fluentui/react-components'
import { RocketRegular, TableRegular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLocale } from '../../contexts/LocaleContext'
import { formatMessage } from '../../i18n/messages'
import {
  parseSqlPerfMetaFromText,
  streamSqlPerformance,
  stripSqlPerfMachineTags,
  type Datasource,
  type SqlPerfMeta,
} from '../../services/chatApi'
import { fetchDatabases } from '../../services/databaseApi'
import { fetchDatasources, type Datasource as DatasourceType } from '../../services/datasourceApi'
import {
  fetchSqlPerformanceRecords,
  type SqlPerformanceRecord,
} from '../../services/sqlPerformanceApi'

type TabId = 'analysis' | 'log'

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    gap: '16px',
    padding: '20px',
    overflow: 'hidden',
  },
  toolbar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '12px',
  },
  selector: {
    minWidth: '180px',
  },
  sqlArea: {
    width: '100%',
    minHeight: '100px',
    '& textarea': {
      fontFamily: 'ui-monospace, "JetBrains Mono", monospace',
      fontSize: '13px',
      lineHeight: 1.6,
    },
  },
  actions: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  resultArea: {
    flex: '1 1 200px',
    minHeight: '200px',
    overflowY: 'auto',
    padding: '16px',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: '14px',
    lineHeight: 1.7,
    '& p': { margin: '0 0 10px' },
    '& p:last-child': { marginBottom: 0 },
    '& h1, & h2, & h3, & h4': {
      margin: '16px 0 8px',
      fontWeight: 600,
    },
    '& ul, & ol': { margin: '8px 0', paddingLeft: '24px' },
    '& li': { marginBottom: '4px' },
    '& code': {
      backgroundColor: tokens.colorNeutralBackground3,
      padding: '2px 6px',
      borderRadius: '4px',
      fontSize: '12px',
    },
    '& pre': {
      margin: '10px 0',
      padding: '12px 14px',
      borderRadius: '8px',
      backgroundColor: tokens.colorNeutralBackground3,
      overflowX: 'auto',
    },
    '& pre code': { padding: 0, backgroundColor: 'transparent' },
    '& table': {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: '12px',
      margin: '10px 0',
    },
    '& th, & td': {
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      padding: '8px 12px',
      textAlign: 'left',
    },
    '& th': {
      backgroundColor: tokens.colorNeutralBackground3,
      fontWeight: 600,
    },
  },
  placeholder: {
    color: tokens.colorNeutralForeground3,
    fontSize: '13px',
  },
  progressLog: {
    marginBottom: '12px',
    padding: '12px',
    borderRadius: '8px',
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: '13px',
    lineHeight: 1.8,
    color: tokens.colorNeutralForeground2,
  },
  progressItem: {
    marginBottom: '4px',
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: '13px',
  },
  tabRow: {
    display: 'flex',
    alignItems: 'stretch',
    gap: 0,
    marginBottom: '12px',
    borderBottom: `2px solid ${tokens.colorNeutralStroke2}`,
    paddingBottom: 0,
  },
  tabItem: {
    display: 'inline-flex',
    alignItems: 'center',
    minWidth: 'auto',
    padding: '10px 20px',
    borderRadius: '8px 8px 0 0',
    marginBottom: '-3px',
    border: `1px solid transparent`,
    borderBottom: 'none',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    fontWeight: 500,
    fontSize: '14px',
    fontFamily: 'inherit',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    outline: 'none',
    '&:hover': {
      color: tokens.colorNeutralForeground1,
      backgroundColor: tokens.colorNeutralBackground3,
    },
    '&:focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  tabItemActive: {
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorBrandForeground1,
    fontWeight: 600,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderBottom: `3px solid ${tokens.colorBrandStroke1}`,
    boxShadow: '0 -1px 2px rgba(0,0,0,0.04)',
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground1,
      color: tokens.colorBrandForeground1,
    },
  },
  logTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  logTableTh: {
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '10px 12px',
    textAlign: 'left',
    fontWeight: 600,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  logTableTd: {
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '10px 12px',
    verticalAlign: 'top',
  },
  logTableSql: {
    maxWidth: '300px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontFamily: 'ui-monospace, monospace',
    fontSize: '12px',
  },
  logTableResult: {
    maxWidth: '400px',
    maxHeight: '120px',
    overflow: 'auto',
    fontSize: '12px',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  logEmpty: {
    color: tokens.colorNeutralForeground3,
    fontSize: '13px',
    padding: '24px',
    textAlign: 'center',
  },
  splitLayout: {
    display: 'flex',
    flexDirection: 'row',
    flex: '1 1 0',
    minHeight: '220px',
    gap: '16px',
    alignItems: 'stretch',
  },
  mainColumn: {
    flex: '1 1 55%',
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
  },
  sideColumn: {
    flex: '0 0 320px',
    maxWidth: '360px',
    borderLeft: `1px solid ${tokens.colorNeutralStroke2}`,
    paddingLeft: '16px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  sideTitle: {
    fontSize: '15px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    margin: 0,
  },
  issueList: {
    margin: '8px 0 0',
    paddingLeft: '18px',
    fontSize: '13px',
    lineHeight: 1.6,
    color: tokens.colorNeutralForeground2,
  },
  issueItem: {
    marginBottom: '6px',
  },
  scoreLabel: {
    textAlign: 'center' as const,
    fontSize: '13px',
    color: tokens.colorNeutralForeground3,
    marginTop: '8px',
  },
})

/** Semi-circle gauge 010 (10 = best) */
function SqlPerfScoreGauge({ score }: { score: number | null }) {
  const { t } = useLocale()
  const cx = 110
  const cy = 102
  const r = 78
  if (score === null) {
    return (
      <svg width={220} height={120} viewBox="0 0 220 120" aria-hidden>
        <text x={cx} y={cy} textAnchor="middle" fill="#605e5c" fontSize={13}>
          {t('sqlPerf.gauge.empty')}
        </text>
      </svg>
    )
  }
  const clamped = Math.max(0, Math.min(10, score))
  const angle = Math.PI - (clamped / 10) * Math.PI
  const nx = cx + Math.cos(angle) * (r - 12)
  const ny = cy - Math.sin(angle) * (r - 12)
  const label =
    clamped >= 9
      ? t('sqlPerf.gauge.excellent')
      : clamped >= 7
        ? t('sqlPerf.gauge.good')
        : clamped >= 5
          ? t('sqlPerf.gauge.fair')
          : clamped >= 3
            ? t('sqlPerf.gauge.belowAvg')
            : t('sqlPerf.gauge.poor')
  return (
    <svg
      width={220}
      height={130}
      viewBox="0 0 220 130"
      aria-label={formatMessage(t('sqlPerf.gauge.aria'), { score: String(clamped) })}
    >
      <defs>
        <linearGradient id="sqlPerfArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c50f1f" />
          <stop offset="45%" stopColor="#ffaa44" />
          <stop offset="100%" stopColor="#107c10" />
        </linearGradient>
      </defs>
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke="url(#sqlPerfArcGrad)"
        strokeWidth={14}
        strokeLinecap="round"
      />
      {[0, 2, 4, 6, 8, 10].map((mark) => {
        const a = Math.PI - (mark / 10) * Math.PI
        const x1 = cx + Math.cos(a) * (r - 4)
        const y1 = cy - Math.sin(a) * (r - 4)
        const x2 = cx + Math.cos(a) * (r + 4)
        const y2 = cy - Math.sin(a) * (r + 4)
        return <line key={mark} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#edebe9" strokeWidth={2} />
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#323130" strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={7} fill="#323130" />
      <text x={cx} y={cy + 36} textAnchor="middle" fontSize={28} fontWeight={700} fill="#242424">
        {clamped}
        <tspan fontSize={14} fontWeight={500} fill="#605e5c">
          {' '}
          / 10
        </tspan>
      </text>
      <text x={cx} y={cy + 54} textAnchor="middle" fontSize={13} fill="#605e5c">
        {label}
      </text>
    </svg>
  )
}

export default function SqlPerformanceAnalysis() {
  const styles = useStyles()
  const { t, locale } = useLocale()
  const [activeTab, setActiveTab] = useState<TabId>('analysis')
  const [datasources, setDatasources] = useState<DatasourceType[]>([])
  const [selectedDatasource, setSelectedDatasource] = useState<DatasourceType | null>(null)
  const [datasourceError, setDatasourceError] = useState<string>()
  const [databases, setDatabases] = useState<string[]>([])
  const [selectedDatabase, setSelectedDatabase] = useState<string | null>(null)
  const [databaseError, setDatabaseError] = useState<string>()
  const [sql, setSql] = useState('')
  const [result, setResult] = useState('')
  const [progressLog, setProgressLog] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()
  const [logRecords, setLogRecords] = useState<SqlPerformanceRecord[]>([])
  const [logLoading, setLogLoading] = useState(false)
  const [logError, setLogError] = useState<string>()
  const abortRef = useRef<AbortController>()
  const [sqlPerfMeta, setSqlPerfMeta] = useState<SqlPerfMeta>({ score: null, issues: [] })

  useEffect(() => {
    fetchDatasources()
      .then((list) => {
        setDatasources(list)
        if (list.length > 0 && !selectedDatasource) {
          setSelectedDatasource(list[0])
        }
      })
      .catch((e) =>
        setDatasourceError(e instanceof Error ? e.message : t('sqlPerf.loadDatasourceFailed'))
      )
  }, [t])

  useEffect(() => {
    if (!selectedDatasource) {
      setDatabases([])
      setSelectedDatabase(null)
      setDatabaseError(undefined)
      return
    }
    setDatabaseError(undefined)
    fetchDatabases(selectedDatasource.host, selectedDatasource.port)
      .then((list: string[]) => {
        setDatabases(list)
        setSelectedDatabase((prev) => (list.includes(prev ?? '') ? prev : list[0] ?? null))
      })
      .catch((e: unknown) => {
        setDatabases([])
        setSelectedDatabase(null)
        setDatabaseError(e instanceof Error ? e.message : t('sqlPerf.loadDatabasesFailed'))
      })
  }, [selectedDatasource, t])

  const loadLogRecords = useCallback(() => {
    setLogError(undefined)
    setLogLoading(true)
    fetchSqlPerformanceRecords(100)
      .then(setLogRecords)
      .catch((e) => setLogError(e instanceof Error ? e.message : t('sqlPerf.loadLogFailed')))
      .finally(() => setLogLoading(false))
  }, [t])

  useEffect(() => {
    if (activeTab === 'log') {
      loadLogRecords()
    }
  }, [activeTab, loadLogRecords])

  const handleAnalyze = useCallback(() => {
    const sqlTrimmed = sql.trim()
    if (!sqlTrimmed) {
      setError(t('sqlPerf.err.sqlRequired'))
      return
    }
    if (!selectedDatasource) {
      setError(t('sqlPerf.err.instanceRequired'))
      return
    }
    if (!selectedDatabase) {
      setError(t('sqlPerf.err.databaseRequired'))
      return
    }

    setError(undefined)
    setResult('')
    setProgressLog([])
    setSqlPerfMeta({ score: null, issues: [] })
    setLoading(true)

    const datasource: Datasource = {
      name: selectedDatasource.name,
      host: selectedDatasource.host,
      port: selectedDatasource.port,
      database: selectedDatabase,
    }

    const accumulated = { current: '' }

    streamSqlPerformance(
      sqlTrimmed,
      datasource,
      {
        onChunk: (chunk) => {
          accumulated.current += chunk
          setResult(stripSqlPerfMachineTags(accumulated.current))
        },
        onProgress: (msg) => {
          setProgressLog((prev) => [...prev, msg])
        },
        onSqlPerfMeta: (meta) => {
          setSqlPerfMeta(meta)
        },
        onComplete: () => {
          const raw = accumulated.current
          setResult(stripSqlPerfMachineTags(raw))
          setSqlPerfMeta((prev) => {
            if (prev.score !== null || prev.issues.length > 0) return prev
            return parseSqlPerfMetaFromText(raw)
          })
          setLoading(false)
        },
        onError: (err) => {
          setError(err.message)
          setLoading(false)
        },
      },
      abortRef,
      true,
      3,
      locale
    )
  }, [sql, selectedDatasource, selectedDatabase, t, locale])

  return (
    <div className={styles.root}>
      <div className={styles.tabRow}>
        <button
          type="button"
          className={`${styles.tabItem} ${activeTab === 'analysis' ? styles.tabItemActive : ''}`}
          onClick={() => setActiveTab('analysis')}
        >
          <RocketRegular style={{ marginRight: 8, verticalAlign: 'middle' }} />
          {t('sqlPerf.tab.analysis')}
        </button>
        <button
          type="button"
          className={`${styles.tabItem} ${activeTab === 'log' ? styles.tabItemActive : ''}`}
          onClick={() => setActiveTab('log')}
        >
          <TableRegular style={{ marginRight: 8, verticalAlign: 'middle' }} />
          {t('sqlPerf.tab.log')}
        </button>
      </div>

      {activeTab === 'analysis' && (
        <>
          <div className={styles.toolbar}>
            <Dropdown
              placeholder={t('sqlPerf.selectInstance')}
              value={
                selectedDatasource
                  ? `${selectedDatasource.name} (${selectedDatasource.host}:${selectedDatasource.port})`
                  : ''
              }
              selectedOptions={
                selectedDatasource
                  ? [`${selectedDatasource.name}|${selectedDatasource.host}|${selectedDatasource.port}`]
                  : []
              }
              className={styles.selector}
          onOptionSelect={(_, data) => {
            const key = data.optionValue as string
            if (!key) return
            const [name, host, portStr] = key.split('|')
            const ds = datasources.find(
              (d) => d.name === name && d.host === host && String(d.port) === portStr
            )
            setSelectedDatasource(ds ?? null)
          }}
        >
          {datasources.map((ds) => {
            const label = `${ds.name} (${ds.host}:${ds.port})`
            return (
              <Option key={`${ds.host}:${ds.port}`} value={`${ds.name}|${ds.host}|${ds.port}`} text={label}>
                {label}
              </Option>
            )
          })}
        </Dropdown>
        <Dropdown
          placeholder={
            selectedDatasource ? t('sqlPerf.selectDatabase') : t('sqlPerf.selectInstanceFirst')
          }
          value={selectedDatabase ?? ''}
          selectedOptions={selectedDatabase ? [selectedDatabase] : []}
          className={styles.selector}
          disabled={!selectedDatasource}
          onOptionSelect={(_, data) => setSelectedDatabase((data.optionValue as string) ?? null)}
        >
          {databases.map((db) => (
            <Option key={db} value={db} text={db}>
              {db}
            </Option>
          ))}
        </Dropdown>
        {datasourceError && <span className={styles.error}>{datasourceError}</span>}
        {databaseError && <span className={styles.error}>{databaseError}</span>}
      </div>

      <div className={styles.sqlArea}>
        <Textarea
          placeholder={t('sqlPerf.sqlPlaceholder')}
          value={sql}
          onChange={(_, d) => setSql(d.value)}
          resize="vertical"
          style={{ width: '100%', minHeight: '100px' }}
        />
      </div>

      <div className={styles.actions}>
        <Button
          appearance="primary"
          icon={loading ? <Spinner size="tiny" /> : <RocketRegular />}
          onClick={handleAnalyze}
          disabled={loading}
        >
          {t('sqlPerf.analyze')}
        </Button>
        {error && <span className={styles.error}>{error}</span>}
      </div>

      <div className={styles.splitLayout}>
        <div className={styles.mainColumn}>
          <div className={styles.resultArea}>
            {progressLog.length > 0 && (
              <div className={styles.progressLog}>
                {progressLog.map((msg, i) => (
                  <div key={i} className={styles.progressItem}>
                    {msg}
                  </div>
                ))}
              </div>
            )}
            {result ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
            ) : (
              <span className={styles.placeholder}>
                {loading
                  ? progressLog.length > 0
                    ? t('sqlPerf.placeholder.progressWithLog')
                    : t('sqlPerf.placeholder.analyzing')
                  : t('sqlPerf.placeholder.idle')}
              </span>
            )}
          </div>
        </div>
        <aside className={styles.sideColumn}>
          <h3 className={styles.sideTitle}>{t('sqlPerf.side.ratingTitle')}</h3>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <SqlPerfScoreGauge score={sqlPerfMeta.score} />
          </div>
          <p className={styles.scoreLabel}>{t('sqlPerf.side.scoreHint')}</p>
          <h3 className={styles.sideTitle}>{t('sqlPerf.side.issuesTitle')}</h3>
          {sqlPerfMeta.issues.length > 0 ? (
            <ul className={styles.issueList}>
              {sqlPerfMeta.issues.map((issue, i) => (
                <li key={i} className={styles.issueItem}>
                  {issue}
                </li>
              ))}
            </ul>
          ) : (
            <span className={styles.placeholder} style={{ fontSize: '13px' }}>
              {loading
                ? t('sqlPerf.side.generating')
                : sqlPerfMeta.score !== null
                  ? t('sqlPerf.side.noIssuesFromModel')
                  : t('sqlPerf.side.none')}
            </span>
          )}
        </aside>
      </div>
        </>
      )}

      {activeTab === 'log' && (
        <div className={styles.resultArea}>
          {logLoading ? (
            <div className={styles.placeholder}>
              <Spinner size="small" /> {t('sqlPerf.log.loading')}
            </div>
          ) : logError ? (
            <span className={styles.error}>{logError}</span>
          ) : logRecords.length === 0 ? (
            <div className={styles.logEmpty}>{t('sqlPerf.log.empty')}</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className={styles.logTable}>
                <thead>
                  <tr>
                    <th className={styles.logTableTh}>ID</th>
                    <th className={styles.logTableTh}>{t('sqlPerf.log.col.instance')}</th>
                    <th className={styles.logTableTh}>{t('sqlPerf.log.col.database')}</th>
                    <th className={styles.logTableTh}>SQL</th>
                    <th className={styles.logTableTh}>{t('sqlPerf.log.col.result')}</th>
                    <th className={styles.logTableTh}>{t('sqlPerf.log.col.time')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logRecords.map((r) => (
                    <tr key={r.id}>
                      <td className={styles.logTableTd}>{r.id}</td>
                      <td className={styles.logTableTd}>
                        {r.host}:{r.port}
                      </td>
                      <td className={styles.logTableTd}>{r.db_name}</td>
                      <td className={styles.logTableTd}>
                        <div className={styles.logTableSql} title={r.sql_text}>
                          {r.sql_text}
                        </div>
                      </td>
                      <td className={styles.logTableTd}>
                        <div className={styles.logTableResult}>
                          {r.result || '-'}
                        </div>
                      </td>
                      <td className={styles.logTableTd}>{r.gmt_create}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
