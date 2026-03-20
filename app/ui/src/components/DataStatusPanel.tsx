import {
  Badge,
  Button,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  makeStyles,
  tokens,
} from '@fluentui/react-components'
import {
  DatabaseRegular,
  ErrorCircleRegular,
  InfoRegular,
  PanelRightContractRegular,
  TableRegular,
  DocumentTextRegular,
} from '@fluentui/react-icons'
import { useEffect, useMemo, useState } from 'react'
import { useLocale } from '../contexts/LocaleContext'
import { formatMessage } from '../i18n/messages'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type {
  ConnectionChartData,
  DataTable,
  ExecutionResult,
  MetricsChartData,
  WorkbenchStatus,
} from '../types/workbench'

type TabId = 'data' | 'chart' | 'log' | 'error'

const useStyles = makeStyles({
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  header: {
    padding: '14px 16px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorBrandForeground1,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  statusBadge: {
    fontSize: '11px',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
  },
  tabPanel: {
    flex: 1,
    overflow: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minHeight: 0,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '32px 24px',
    color: tokens.colorNeutralForeground3,
    fontSize: '13px',
    textAlign: 'center',
  },
  emptyIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    backgroundColor: tokens.colorNeutralBackground3,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: tokens.colorNeutralForeground3,
    fontSize: '24px',
  },
  tableWrapper: {
    overflow: 'auto',
    maxHeight: '400px',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  dataTable: {
    width: 'max-content',
    minWidth: '100%',
    borderCollapse: 'collapse',
    fontSize: '12px',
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
    color: tokens.colorNeutralForeground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    whiteSpace: 'nowrap',
  },
  pagination: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '8px 12px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: '12px',
    color: tokens.colorNeutralForeground2,
  },
  paginationControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  trHover: {
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground3,
    },
  },
  textBlock: {
    padding: '12px 14px',
    borderRadius: '8px',
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: '13px',
    lineHeight: 1.6,
    color: tokens.colorNeutralForeground1,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '12px',
  },
  statusRunning: {
    backgroundColor: tokens.colorPaletteBlueBackground2,
    color: tokens.colorPaletteBlueForeground2,
  },
  statusSuccess: {
    backgroundColor: tokens.colorPaletteGreenBackground2,
    color: tokens.colorPaletteGreenForeground1,
  },
  statusError: {
    backgroundColor: tokens.colorPaletteRedBackground2,
    color: tokens.colorPaletteRedForeground1,
  },
  sectionTitle: {
    fontSize: '11px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground3,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '8px',
  },
  tabBar: {
    display: 'flex',
    gap: '4px',
    padding: '8px 12px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    flexShrink: 0,
  },
  tabButton: {
    minWidth: 'auto',
    fontSize: '12px',
  },
})

export interface DataStatusPanelProps {
  results?: ExecutionResult[]
  status?: WorkbenchStatus
  isLoading?: boolean
  onCollapse?: () => void
}

const PAGE_SIZES = [20, 50, 100, 200, 500]

const CHART_COLORS = [
  '#0078d4',
  '#107c10',
  '#d83b01',
  '#8764b8',
  '#00b7c3',
  '#ff8c00',
  '#e74856',
  '#5c2d91',
]

const CHART_HEIGHT = 160

function SingleMetricChart({
  title,
  dataKey,
  data,
  color,
}: {
  title: string
  dataKey: string
  data: Array<Record<string, string | number>>
  color: string
}) {
  return (
    <div
      style={{
        flex: '1 1 48%',
        minWidth: 200,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: 8,
        borderRadius: 8,
        border: `1px solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground2,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 600, color: tokens.colorNeutralForeground1 }}>
        {title}
      </div>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="2 2" stroke={tokens.colorNeutralStroke2} />
          <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke={tokens.colorNeutralForeground3} />
          <YAxis tick={{ fontSize: 10 }} stroke={tokens.colorNeutralForeground3} width={48} />
          <Tooltip
            contentStyle={{
              fontSize: 11,
              borderRadius: 6,
              border: `1px solid ${tokens.colorNeutralStroke2}`,
            }}
            formatter={(value: unknown) =>
              [String(value ?? ''), title] as [React.ReactNode, string]
            }
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.fullTime ?? ''
            }
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            dot={{ r: 1.5 }}
            activeDot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function ConnectionSessionChartRender({ data }: { data: ConnectionChartData }) {
  const { t } = useLocale()
  if (data.error) {
    return (
      <div style={{ padding: 16, color: tokens.colorStatusDangerForeground1, fontSize: 13 }}>
        {data.error}
      </div>
    )
  }
  const barData = [
    { name: t('dataPanel.chart.conn.maxConnections'), value: data.maxConnections },
    { name: t('dataPanel.chart.conn.totalConnections'), value: data.threadsConnected },
    { name: t('dataPanel.chart.conn.activeSessions'), value: data.activeSessions },
    { name: t('dataPanel.chart.conn.waitingSessions'), value: data.waitingSessions },
    { name: t('dataPanel.chart.conn.availableSlots'), value: data.availableConnections },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 12, color: tokens.colorNeutralForeground2 }}>
        {formatMessage(t('dataPanel.chart.conn.subtitle'), {
          host: data.host,
          port: String(data.port),
        })}
      </div>
      <div style={{ fontSize: 12, color: tokens.colorNeutralForeground1 }}>
        {formatMessage(t('dataPanel.chart.conn.usageLine'), {
          used: String(data.usagePercent),
          avail: String(data.availablePercent),
        })}
      </div>
      <div style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={barData} margin={{ top: 8, right: 16, left: 8, bottom: 48 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.colorNeutralStroke2} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              formatter={(v: number) => [v, t('dataPanel.chart.tooltipValue')]}
              labelFormatter={(label) => String(label)}
            />
            <Bar dataKey="value" fill={tokens.colorBrandBackground} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function MetricsChartRender({ data }: { data: MetricsChartData }) {
  const { t } = useLocale()
  if (data.error && data.datasets.length === 0) {
    return (
      <div style={{ padding: 16, color: tokens.colorStatusDangerForeground1, fontSize: 13 }}>
        {data.error}
      </div>
    )
  }
  if (data.times.length === 0 || data.datasets.length === 0) {
    return (
      <div style={{ padding: 16, color: tokens.colorNeutralForeground3, fontSize: 13 }}>
        {t('dataPanel.chart.metrics.empty')}
      </div>
    )
  }
  const chartData = data.times.map((timeStr, i) => {
    const point: Record<string, string | number> = {
      time: timeStr.slice(-8),
      fullTime: timeStr,
    }
    data.datasets.forEach((ds) => {
      point[ds.metricName] = ds.values[i] ?? 0
    })
    return point
  })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 12, color: tokens.colorNeutralForeground2 }}>
        {formatMessage(t('dataPanel.chart.metrics.subtitle'), {
          host: data.host,
          port: String(data.port),
        })}
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          rowGap: 12,
        }}
      >
        {data.datasets.map((ds, i) => (
          <SingleMetricChart
            key={ds.metricKey}
            title={ds.metricName}
            dataKey={ds.metricName}
            data={chartData}
            color={CHART_COLORS[i % CHART_COLORS.length]}
          />
        ))}
      </div>
    </div>
  )
}

function DataTableRender({ table }: { table: DataTable }) {
  const classes = useStyles()
  const { t } = useLocale()
  const { columns, rows } = table
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)

  const totalRows = rows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startRow = (currentPage - 1) * pageSize
  const endRow = Math.min(startRow + pageSize, totalRows)
  const pageRows = rows.slice(startRow, endRow)

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setPage(1)
  }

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
          {formatMessage(t('dataPanel.pagination.range'), {
            start: String(startRow + 1),
            end: String(endRow),
            total: String(totalRows),
          })}
        </span>
        <div className={classes.paginationControls}>
          <span>{t('dataPanel.pagination.perPage')}</span>
          <select
            value={pageSize}
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            style={{
              padding: '2px 6px',
              borderRadius: '4px',
              border: `1px solid ${tokens.colorNeutralStroke2}`,
              fontSize: '12px',
            }}
          >
            {PAGE_SIZES.map((s) => (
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
            {t('dataPanel.pagination.prev')}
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
            {t('dataPanel.pagination.next')}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function DataStatusPanel({ results = [], status = 'idle', isLoading, onCollapse }: DataStatusPanelProps) {
  const classes = useStyles()
  const { t } = useLocale()
  const [activeTab, setActiveTab] = useState<TabId>('data')

  const statusConfig = useMemo<
    Record<WorkbenchStatus, { label: string; color: 'success' | 'warning' | 'danger' | 'informative'; icon: React.ReactNode }>
  >(
    () => ({
      idle: { label: t('dataPanel.status.idle'), color: 'informative', icon: <DatabaseRegular /> },
      running: { label: t('dataPanel.status.running'), color: 'informative', icon: <Spinner size="tiny" /> },
      success: { label: t('dataPanel.status.success'), color: 'success', icon: <InfoRegular /> },
      error: { label: t('dataPanel.status.error'), color: 'danger', icon: <ErrorCircleRegular /> },
    }),
    [t]
  )

  const { tables, charts, connectionCharts, texts, statuses, errors } = useMemo(() => {
    const tableList: DataTable[] = []
    const c: MetricsChartData[] = []
    const cc: ConnectionChartData[] = []
    const txt: string[] = []
    const st: string[] = []
    const err: string[] = []
    for (const r of results) {
      if (r.type === 'table' && typeof r.content === 'object' && 'columns' in r.content) {
        tableList.push(r.content as DataTable)
      } else if (r.type === 'chart' && typeof r.content === 'object' && r.content !== null) {
        const ch = r.content as Record<string, unknown>
        if (ch.kind === 'connection') {
          cc.push(r.content as ConnectionChartData)
        } else if ('times' in ch) {
          c.push(r.content as MetricsChartData)
        }
      } else if (r.type === 'text' && typeof r.content === 'string') {
        txt.push(r.content)
      } else if (r.type === 'status' && typeof r.content === 'string') {
        st.push(r.content)
      } else if (r.type === 'error' && typeof r.content === 'string') {
        err.push(r.content)
      }
    }
    return { tables: tableList, charts: c, connectionCharts: cc, texts: txt, statuses: st, errors: err }
  }, [results])

  const chartCount = charts.length + connectionCharts.length
  const hasData = tables.length > 0 || chartCount > 0 || texts.length > 0
  const hasErrors = errors.length > 0

  useEffect(() => {
    if (chartCount > 0 && activeTab === 'data' && tables.length === 0) {
      setActiveTab('chart')
    }
  }, [chartCount, tables.length, activeTab])

  const statusInfo = statusConfig[status]

  return (
    <div className={classes.panel}>
      <div className={classes.header}>
        <div className={classes.headerTitle}>
          <TableRegular />
          {t('dataPanel.title')}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onCollapse && (
            <Button
              appearance="subtle"
              size="small"
              icon={<PanelRightContractRegular />}
              title={t('dataPanel.collapse')}
              onClick={onCollapse}
            />
          )}
          <Badge
            appearance="tint"
            color={statusInfo.color}
            shape="rounded"
            className={classes.statusBadge}
            icon={isLoading ? <Spinner size="tiny" /> : (statusInfo.icon as React.ReactElement)}
          >
            {isLoading ? t('dataPanel.loading') : statusInfo.label}
          </Badge>
        </div>
      </div>

      <div className={classes.content}>
        {!hasData && !hasErrors && statuses.length === 0 ? (
          <div className={classes.tabPanel}>
            <div className={classes.emptyState}>
              <div className={classes.emptyIcon}>
                <DatabaseRegular />
              </div>
              <div>{t('dataPanel.empty.line1')}</div>
              <div style={{ fontSize: 12 }}>{t('dataPanel.empty.line2')}</div>
            </div>
          </div>
        ) : (
          <>
            <div className={classes.tabBar}>
              <Button
                appearance={activeTab === 'data' ? 'primary' : 'subtle'}
                size="small"
                className={classes.tabButton}
                icon={<TableRegular />}
                onClick={() => setActiveTab('data')}
              >
                {t('dataPanel.tab.data')}
                {tables.length > 0 ? ` (${tables.length})` : ''}
              </Button>
              {chartCount > 0 && (
                <Button
                  appearance={activeTab === 'chart' ? 'primary' : 'subtle'}
                  size="small"
                  className={classes.tabButton}
                  icon={<TableRegular />}
                  onClick={() => setActiveTab('chart')}
                >
                  {t('dataPanel.tab.chart')} ({chartCount})
                </Button>
              )}
              <Button
                appearance={activeTab === 'log' ? 'primary' : 'subtle'}
                size="small"
                className={classes.tabButton}
                icon={<DocumentTextRegular />}
                onClick={() => setActiveTab('log')}
              >
                {t('dataPanel.tab.log')}
                {(statuses.length + texts.length) > 0
                  ? ` (${statuses.length + texts.length})`
                  : ''}
              </Button>
              {hasErrors && (
                <Button
                  appearance={activeTab === 'error' ? 'primary' : 'subtle'}
                  size="small"
                  className={classes.tabButton}
                  icon={<ErrorCircleRegular />}
                  onClick={() => setActiveTab('error')}
                >
                  {t('dataPanel.tab.error')} ({errors.length})
                </Button>
              )}
            </div>
            <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', minHeight: 0 }} className={classes.tabPanel}>
              {activeTab === 'data' && (
                tables.length === 0 && chartCount === 0 ? (
                  <div className={classes.emptyState}>
                    <div className={classes.emptyIcon}><TableRegular /></div>
                    {t('dataPanel.noTableData')}
                  </div>
                ) : (
                  <>
                    {tables.map((table, i) => (
                      <div key={`t-${i}`}>
                        <div className={classes.sectionTitle}>
                          {formatMessage(t('dataPanel.resultSet'), { n: String(i + 1) })}
                        </div>
                        <DataTableRender table={table} />
                      </div>
                    ))}
                  </>
                )
              )}
              {activeTab === 'chart' && chartCount > 0 && (
                <>
                  {connectionCharts.map((chart, i) => (
                    <div key={`conn-${i}`}>
                      <div className={classes.sectionTitle}>
                        {connectionCharts.length > 1
                          ? formatMessage(t('dataPanel.section.connectionIndexed'), {
                              n: String(i + 1),
                            })
                          : t('dataPanel.section.connection')}
                      </div>
                      <ConnectionSessionChartRender data={chart} />
                    </div>
                  ))}
                  {charts.map((chart, i) => (
                    <div key={`met-${i}`}>
                      <div className={classes.sectionTitle}>
                        {formatMessage(t('dataPanel.section.metrics'), { n: String(i + 1) })}
                      </div>
                      <MetricsChartRender data={chart} />
                    </div>
                  ))}
                </>
              )}
              {activeTab === 'log' && (
                <>
                  {statuses.map((s, i) => (
                    <div key={`s-${i}`} className={`${classes.statusRow} ${classes.statusRunning}`}>
                      <InfoRegular /> {s}
                    </div>
                  ))}
                  {texts.map((text, i) => (
                    <div key={`t-${i}`} className={classes.textBlock}>
                      {text}
                    </div>
                  ))}
                  {statuses.length === 0 && texts.length === 0 && (
                    <div className={classes.emptyState}>{t('dataPanel.log.empty')}</div>
                  )}
                </>
              )}
              {activeTab === 'error' && hasErrors && (
                errors.map((e, i) => (
                  <MessageBar key={i} intent="error">
                    <MessageBarBody>
                      <MessageBarTitle>{t('dataPanel.error.title')}</MessageBarTitle>
                      {e}
                    </MessageBarBody>
                  </MessageBar>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
