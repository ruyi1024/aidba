import {
  Button,
  Dropdown,
  makeStyles,
  Option,
  Spinner,
  Textarea,
  tokens,
} from '@fluentui/react-components'
import { ArrowRightRegular, PanelRightContractRegular, PanelRightExpandRegular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { nl2sql } from '../../services/chatApi'
import { fetchDatabases } from '../../services/databaseApi'
import {
  fetchDatasources,
  fetchDatasourceTypes,
  type Datasource,
} from '../../services/datasourceApi'
import type { DataTable, ExecutionResult } from '../../types/workbench'

type DbOption = { datasource: Datasource; database: string; label: string; value: string }

const MIN_LEFT = 280
const MIN_RIGHT = 280
const DEFAULT_LEFT = 360

const useStyles = makeStyles({
  page: {
    display: 'flex',
    height: 'calc(100vh - 120px)',
    minHeight: 0,
    overflow: 'hidden',
  },
  left: {
    minWidth: 0,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '12px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
    position: 'relative',
  },
  resizer: {
    width: '6px',
    flexShrink: 0,
    cursor: 'col-resize',
    backgroundColor: tokens.colorNeutralStroke2,
    transition: 'background-color 150ms',
    '&:hover': {
      backgroundColor: tokens.colorBrandStroke1,
    },
  },
  expandTab: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 10,
    minWidth: 'auto',
    padding: '8px 6px',
    borderRadius: '8px 0 0 8px',
    borderRight: 'none',
    boxShadow: `-2px 0 8px ${tokens.colorNeutralShadowAmbient}`,
  },
  leftHeader: {
    padding: '16px 20px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
  },
  leftBody: {
    flex: 1,
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: 0,
  },
  dbSelectLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground2,
  },
  dbSelect: {
    width: '100%',
  },
  inputRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  input: {
    width: '100%',
    minHeight: '100px',
  },
  queryBtn: {
    flexShrink: 0,
    alignSelf: 'flex-start',
  },
  hint: {
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
  },
  right: {
    minWidth: 0,
    minHeight: 0,
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: '12px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  rightHeader: {
    padding: '14px 20px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collapseBtn: {
    flexShrink: 0,
  },
  rightBody: {
    flex: 1,
    overflow: 'auto',
    padding: '20px',
    minHeight: 0,
  },
  tableWrapper: {
    overflow: 'auto',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  dataTable: {
    width: 'max-content',
    minWidth: '100%',
    borderCollapse: 'collapse',
    fontSize: 12,
  },
  th: {
    padding: '10px 12px',
    textAlign: 'left',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground3,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '8px 12px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    color: tokens.colorNeutralForeground1,
  },
  trHover: {
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground3Hover,
    },
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '48px',
    color: tokens.colorNeutralForeground3,
    fontSize: '13px',
    textAlign: 'center',
  },
  pagination: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    gap: '12px',
  },
  paginationControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
})

function parseAllMarkdownTables(content: string): ExecutionResult[] {
  const results: ExecutionResult[] = []
  const regex = /\|(.+)\|\n\|[-:\s|]+\|\n((?:\|.+\|\n?)+)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    const headerRow = match[1]
    const dataRows = match[2].trim().split('\n')
    const columns = headerRow.split('|').map((c) => c.trim()).filter(Boolean)
    const rows = dataRows.map((row) => {
      const cells = row.split('|').map((c) => c.trim()).filter(Boolean)
      const obj: Record<string, unknown> = {}
      columns.forEach((col, i) => {
        obj[col] = cells[i] ?? ''
      })
      return obj
    })
    if (columns.length > 0 && rows.length > 0) {
      results.push({ type: 'table', content: { columns, rows }, timestamp: Date.now() })
    }
  }
  return results
}

function tryParseData(content: string): ExecutionResult[] {
  const tableResults = parseAllMarkdownTables(content)
  if (tableResults.length > 0) return tableResults
  try {
    const parsed = JSON.parse(content)
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
      const first = parsed[0] as Record<string, unknown>
      const columns = Object.keys(first)
      const rows = parsed as Record<string, unknown>[]
      return [{ type: 'table', content: { columns, rows }, timestamp: Date.now() }]
    }
  } catch {
    // ignore
  }
  return []
}

function DataTableBlock({ table }: { table: DataTable }) {
  const classes = useStyles()
  const { columns, rows } = table
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const totalRows = rows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startRow = (currentPage - 1) * pageSize
  const endRow = Math.min(startRow + pageSize, totalRows)
  const pageRows = rows.slice(startRow, endRow)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      <div className={classes.tableWrapper}>
        <table className={classes.dataTable}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col} className={classes.th}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr key={startRow + i} className={classes.trHover}>
                {columns.map((col) => (
                  <td key={col} className={classes.td}>
                    {String(row[col] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={classes.pagination}>
        <span>
          第 {startRow + 1}-{endRow} 条，共 {totalRows} 条
        </span>
        <div className={classes.paginationControls}>
          <span>每页</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value))
              setPage(1)
            }}
            style={{
              padding: '2px 6px',
              borderRadius: 4,
              border: `1px solid ${tokens.colorNeutralStroke2}`,
              fontSize: 12,
            }}
          >
            {[20, 50, 100, 200, 500].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Button
            appearance="subtle"
            size="small"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            上一页
          </Button>
          <span>
            {currentPage} / {totalPages}
          </span>
          <Button
            appearance="subtle"
            size="small"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function AiQueryData() {
  const classes = useStyles()
  const layoutRef = useRef<HTMLDivElement>(null)
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string>()
  const [dbOptions, setDbOptions] = useState<DbOption[]>([])
  const [selectedOption, setSelectedOption] = useState<DbOption | null>(null)
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [results, setResults] = useState<ExecutionResult[]>([])
  const [leftWidth, setLeftWidth] = useState(DEFAULT_LEFT)
  const [isDragging, setIsDragging] = useState(false)
  const [isRightCollapsed, setIsRightCollapsed] = useState(false)
  const showRightPanel = !isRightCollapsed

  useEffect(() => {
    if (!isDragging) return
    const onMove = (e: MouseEvent) => {
      const el = layoutRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const totalWidth = rect.width
      let w = e.clientX - rect.left
      w = Math.max(MIN_LEFT, Math.min(totalWidth - MIN_RIGHT - 6, w))
      setLeftWidth(w)
    }
    const onUp = () => setIsDragging(false)
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging])

  useEffect(() => {
    setLoadingOptions(true)
    Promise.all([fetchDatasources(), fetchDatasourceTypes()])
      .then(([dsList, typeList]) => {
        if (dsList.length === 0) {
          setDbOptions([])
          setSelectedOption(null)
          setLoadingOptions(false)
          return
        }
        const typeMap = Object.fromEntries(typeList.map((t) => [t.code.toLowerCase(), t.name]))
        Promise.all(
          dsList.map((ds) =>
            fetchDatabases(ds.host, ds.port).then((dbs) =>
              dbs.map((db) => {
                const typeName = typeMap[(ds.datasourceType ?? 'mysql').toLowerCase()] ?? 'MySQL'
                const addr = `${ds.host}:${ds.port}`
                return {
                  datasource: ds,
                  database: db,
                  label: `${typeName} · ${db} · ${addr}`,
                  value: `${ds.host}|${ds.port}|${db}`,
                } as DbOption
              })
            )
          )
        )
          .then((arrs) => {
            const opts = arrs.flat()
            setDbOptions(opts)
            setSelectedOption((prev) => {
              if (!prev || !opts.some((o) => o.value === prev.value)) return opts[0] ?? null
              return prev
            })
          })
          .catch(() => setDbOptions([]))
          .finally(() => setLoadingOptions(false))
      })
      .catch(() => {
        setDbOptions([])
        setSelectedOption(null)
        setLoadingOptions(false)
      })
  }, [])

  const handleQuery = useCallback(async () => {
    const text = inputValue.trim()
    if (!text || sending) return
    if (!selectedOption) {
      setError('请先选择查询的数据库')
      return
    }

    setError(undefined)
    setSending(true)
    setResults([])

    try {
      const content = await nl2sql(
        {
          name: selectedOption.datasource.name,
          host: selectedOption.datasource.host,
          port: selectedOption.datasource.port,
        },
        selectedOption.database,
        text
      )
      const parsed = tryParseData(content ?? '')
      const tables = parsed.filter((r) => r.type === 'table')
      setResults(tables.length > 0 ? tables : parsed)
    } catch (e) {
      setError(e instanceof Error ? e.message : '查询失败')
      setResults([])
    } finally {
      setSending(false)
    }
  }, [inputValue, sending, selectedOption])

  const tables = results.filter(
    (r): r is ExecutionResult & { type: 'table'; content: DataTable } =>
      r.type === 'table' && typeof r.content === 'object' && 'columns' in r.content
  )

  return (
    <div ref={layoutRef} className={classes.page}>
      <div
        className={classes.left}
        style={{
          flex: showRightPanel ? `0 0 ${leftWidth}px` : '1 1 0',
          minWidth: showRightPanel ? MIN_LEFT : 0,
        }}
      >
        <div className={classes.leftHeader}>AI 数据查询</div>
        <div className={classes.leftBody}>
          <div>
            <div className={classes.dbSelectLabel}>查询数据库</div>
            <Dropdown
              className={classes.dbSelect}
              placeholder={loadingOptions ? '加载中…' : dbOptions.length === 0 ? '暂无可用数据库，请先配置数据源' : '请选择数据库'}
              value={selectedOption?.label ?? ''}
              selectedOptions={selectedOption ? [selectedOption.value] : []}
              onOptionSelect={(_, data) => {
                const val = data.optionValue as string
                const opt = dbOptions.find((o) => o.value === val)
                setSelectedOption(opt ?? null)
                setError(undefined)
              }}
              disabled={loadingOptions || dbOptions.length === 0}
              appearance="outline"
            >
              {dbOptions.map((o) => (
                <Option key={o.value} value={o.value} text={o.label}>
                  {o.label}
                </Option>
              ))}
            </Dropdown>
          </div>
          <div className={classes.inputRow}>
            <Textarea
              className={classes.input}
              placeholder="用自然语言描述要查询的数据，例如：查询 datasource 表的前 10 条"
              value={inputValue}
              onChange={(_, d) => setInputValue(d.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleQuery()}
              disabled={sending}
              resize="vertical"
              appearance="outline"
            />
            <Button
              className={classes.queryBtn}
              appearance="primary"
              icon={sending ? <Spinner size="tiny" /> : <ArrowRightRegular />}
              onClick={handleQuery}
              disabled={sending || !selectedOption || !inputValue.trim()}
            >
              查询
            </Button>
          </div>
          <div className={classes.hint}>
            基于 meta_table、meta_column 元数据，将自然语言转为 SQL 并执行一次查询
          </div>
          {error && (
            <div style={{ color: tokens.colorStatusDangerForeground1, fontSize: 12 }}>{error}</div>
          )}
        </div>
        {isRightCollapsed && (
          <Button
            className={classes.expandTab}
            appearance="secondary"
            icon={<PanelRightExpandRegular />}
            title="展开数据"
            onClick={() => setIsRightCollapsed(false)}
          />
        )}
      </div>
      {showRightPanel && (
        <>
          <div
            className={classes.resizer}
            role="separator"
            aria-label="调整左右面板宽度"
            onMouseDown={() => setIsDragging(true)}
          />
          <div className={classes.right} style={{ flex: '1 1 0', minWidth: MIN_RIGHT }}>
            <div className={classes.rightHeader}>
              <span>查询结果</span>
              <Button
                className={classes.collapseBtn}
                appearance="subtle"
                size="small"
                icon={<PanelRightContractRegular />}
                title="收起"
                onClick={() => setIsRightCollapsed(true)}
              />
            </div>
            <div className={classes.rightBody}>
              {sending && tables.length === 0 ? (
                <div className={classes.emptyState}>
                  <Spinner size="large" />
                  <span>正在查询…</span>
                </div>
              ) : tables.length === 0 ? (
                <div className={classes.emptyState}>
                  <span>在左侧输入自然语言，系统将自动转为 SQL 并执行</span>
                  <span style={{ fontSize: 12 }}>
                    需先执行「MySQL元数据采集」任务以获取表结构
                  </span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {tables.map((r, i) => (
                    <div key={i}>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: tokens.colorNeutralForeground2,
                          marginBottom: 8,
                        }}
                      >
                        结果集 #{i + 1}
                      </div>
                      <DataTableBlock table={r.content} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
