import {
  Button,
  Dropdown,
  makeStyles,
  Option,
  Spinner,
  Textarea,
  tokens,
} from '@fluentui/react-components'
import { ArrowRightRegular, BotRegular, PersonRegular, DatabaseRegular } from '@fluentui/react-icons'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLocale } from '../contexts/LocaleContext'
import { formatMessage } from '../i18n/messages'
import { sendChat, streamChat, type ChatMessage } from '../services/chatApi'
import { fetchDatabases } from '../services/databaseApi'
import {
  fetchDatasources,
  fetchDatasourceTypes,
  type Datasource,
  type DatasourceTypeItem,
} from '../services/datasourceApi'
import { fetchConnectionSessionChart } from '../services/connectionStatsApi'
import { extractTimePointFromMessage, fetchMetrics } from '../services/metricsApi'
import type { ExecutionResult } from '../types/workbench'

function isMetricsAnalysisRequest(text: string): boolean {
  const s = text.trim().toLowerCase()
  return (
    s.includes('监控指标分析') ||
    s.includes('监控分析') ||
    s.includes('查询监控数据') ||
    s.includes('监控数据') ||
    s.includes('数据库监控分析') ||
    s.includes('性能趋势') ||
    s.includes('近10分钟指标') ||
    s.includes('近 10 分钟指标') ||
    s.includes('metrics analysis') ||
    s.includes('monitoring analysis') ||
    s.includes('monitoring metrics') ||
    s.includes('query monitoring') ||
    s.includes('monitoring data') ||
    s.includes('database monitoring') ||
    s.includes('performance trend') ||
    s.includes('last 10 minutes') ||
    s.includes('past 10 minutes') ||
    s.includes('10 minute metrics') ||
    s.includes('10-minute metrics')
  )
}

/** 连接会话分析（合并原活动/等待会话） */
function isConnectionSessionAnalysisRequest(text: string): boolean {
  const s = text.trim().toLowerCase()
  if (isMetricsAnalysisRequest(text)) return false
  return (
    s.includes('连接会话分析') ||
    s.includes('连接数分析') ||
    s.includes('会话分析') ||
    s.includes('活动会话') ||
    s.includes('活动连接') ||
    s.includes('活动进程') ||
    s.includes('非空闲连接') ||
    s.includes('等待会话') ||
    s.includes('等待连接') ||
    s.includes('等待进程') ||
    (s.includes('连接数') && (s.includes('分析') || s.includes('查看'))) ||
    (s.includes('会话') && s.includes('连接') && (s.includes('分析') || s.includes('查看'))) ||
    s.includes('connection session analysis') ||
    s.includes('connection analysis') ||
    s.includes('session analysis') ||
    s.includes('active sessions') ||
    s.includes('active connections') ||
    s.includes('non-idle connections') ||
    s.includes('waiting sessions') ||
    s.includes('waiting connections') ||
    (s.includes('connection') && s.includes('count') && (s.includes('analysis') || s.includes('view'))) ||
    (s.includes('session') && s.includes('connection') && (s.includes('analysis') || s.includes('view')))
  )
}

export interface DisplayMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  isStreaming?: boolean
  progress?: string[]
}

export interface ChatPanelProps {
  onDataUpdate?: (results: ExecutionResult[]) => void
  onStatusChange?: (sending: boolean) => void
}

const useStyles = makeStyles({
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  header: {
    padding: '14px 16px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorBrandForeground1,
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  message: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    maxWidth: '100%',
  },
  messageIcon: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    fontSize: '14px',
  },
  messageIconUser: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
  },
  messageIconAssistant: {
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground2,
  },
  messageContent: {
    flex: 1,
    minWidth: 0,
    fontSize: '13px',
    lineHeight: '1.7',
    color: tokens.colorNeutralForeground1,
    wordBreak: 'break-word',
    '& p': { margin: '0 0 10px' },
    '& p:last-child': { marginBottom: 0 },
    '& h1, & h2, & h3, & h4': {
      margin: '16px 0 8px',
      fontWeight: 600,
    },
    '& h1': { fontSize: '18px' },
    '& h2': { fontSize: '16px' },
    '& h3, & h4': { fontSize: '14px' },
    '& ul, & ol': { margin: '8px 0', paddingLeft: '24px' },
    '& li': { marginBottom: '4px' },
    '& code': {
      backgroundColor: tokens.colorNeutralBackground3,
      padding: '2px 6px',
      borderRadius: '4px',
      fontSize: '12px',
      fontFamily: 'ui-monospace, monospace',
    },
    '& pre': {
      margin: '10px 0',
      padding: '12px 14px',
      borderRadius: '8px',
      backgroundColor: tokens.colorNeutralBackground3,
      overflowX: 'auto',
    },
    '& pre code': {
      padding: 0,
      backgroundColor: 'transparent',
    },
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
      fontWeight: 600,
      backgroundColor: tokens.colorNeutralBackground3,
    },
    '& blockquote': {
      margin: '10px 0',
      padding: '8px 14px',
      borderLeft: `4px solid ${tokens.colorNeutralStroke1}`,
      color: tokens.colorNeutralForeground2,
    },
  },
  datasourceRow: {
    padding: '8px 16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: '12px',
    color: tokens.colorNeutralForeground2,
  },
  datasourceLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
  },
  typeSelect: {
    minWidth: '120px',
  },
  datasourceSelect: {
    minWidth: '180px',
  },
  databaseSelect: {
    minWidth: '160px',
  },
  quickPromptsRow: {
    padding: '8px 16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: '12px',
  },
  quickPromptBtn: {
    minWidth: 'auto',
    height: '28px',
    padding: '0 10px',
  },
  inputRow: {
    padding: '14px 16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-end',
    backgroundColor: tokens.colorNeutralBackground2,
  },
  input: {
    flex: 1,
    minWidth: 0,
  },
  sendBtn: {
    flexShrink: 0,
  },
})

let messageId = 0
function nextId() {
  return `msg-${Date.now()}-${++messageId}`
}

/** 判断是否为数据查询意图（查询数据、查数、SELECT 等） */
function isDataQueryIntent(text: string): boolean {
  const s = text.trim()
  return (
    /查询数据|查数|执行查询|查一下|SELECT\s/i.test(s) ||
    /^SELECT\s/i.test(s) ||
    /query data|run query|execute query|fetch data|get rows/i.test(s)
  )
}

/** 移除内容中的 Markdown 表格，返回剩余文本 */
function stripMarkdownTables(content: string): string {
  return content.replace(/\|(.+)\|\n\|[-:\s|]+\|\n((?:\|.+\|\n?)+)/g, '').trim()
}

/** 解析内容中所有 Markdown 表格 */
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

/** Try to parse table from markdown or JSON-like content */
function tryParseData(content: string): ExecutionResult[] {
  const results: ExecutionResult[] = []

  // 解析所有 Markdown 表格
  const tableResults = parseAllMarkdownTables(content)
  if (tableResults.length > 0) {
    results.push(...tableResults)
  }

  // 若无表格，尝试 JSON 数组
  if (results.length === 0) {
    try {
      const parsed = JSON.parse(content)
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
        const first = parsed[0] as Record<string, unknown>
        const columns = Object.keys(first)
        const rows = parsed as Record<string, unknown>[]
        results.push({ type: 'table', content: { columns, rows }, timestamp: Date.now() })
      }
    } catch {
      // Not JSON, ignore
    }
  }

  if (results.length === 0) {
    results.push({ type: 'text', content, timestamp: Date.now() })
  }
  return results
}

export function ChatPanel({ onDataUpdate, onStatusChange }: ChatPanelProps) {
  const classes = useStyles()
  const { t } = useLocale()
  const quickPrompts = useMemo(
    () =>
      [
        t('chat.quick.dbOverview'),
        t('chat.quick.connectionSession'),
        t('chat.quick.metrics'),
        t('chat.quick.sqlOptimize'),
        t('chat.quick.capacity'),
        t('chat.quick.tableStructure'),
        t('chat.quick.showCreateTable'),
        t('chat.quick.queryData'),
      ] as const,
    [t]
  )
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const [streamError, setStreamError] = useState<string>()
  const [types, setTypes] = useState<DatasourceTypeItem[]>([])
  const [selectedType, setSelectedType] = useState<string>('mysql')
  const [datasources, setDatasources] = useState<Datasource[]>([])
  const [selectedDatasource, setSelectedDatasource] = useState<Datasource | null>(null)
  const [datasourceError, setDatasourceError] = useState<string>()
  const [databases, setDatabases] = useState<string[]>([])
  const [selectedDatabase, setSelectedDatabase] = useState<string | null>(null)
  const [databaseError, setDatabaseError] = useState<string>()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController>()
  const accumulatedRef = useRef('')
  const progressLinesRef = useRef<string[]>([])

  useEffect(() => {
    fetchDatasourceTypes()
      .then((list) => {
        setTypes(list)
        if (list.length > 0 && !list.some((t) => t.code === selectedType)) {
          setSelectedType(list[0].code)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchDatasources()
      .then((list) => {
        setDatasources(list)
      })
      .catch((e) =>
        setDatasourceError(e instanceof Error ? e.message : t('chat.loadDatasourceFailed'))
      )
  }, [t])

  const filteredDatasources = datasources.filter(
    (d) => (d.datasourceType ?? 'mysql').toLowerCase() === selectedType.toLowerCase()
  )

  useEffect(() => {
    if (filteredDatasources.length > 0 && !selectedDatasource) {
      setSelectedDatasource(filteredDatasources[0])
      return
    }
    if (!selectedDatasource) return
    const match = filteredDatasources.some(
      (d) =>
        d.name === selectedDatasource.name &&
        d.host === selectedDatasource.host &&
        d.port === selectedDatasource.port
    )
    if (!match) {
      setSelectedDatasource(filteredDatasources[0] ?? null)
      setSelectedDatabase(null)
    }
  }, [selectedType, filteredDatasources, selectedDatasource])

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
        setDatabaseError(e instanceof Error ? e.message : t('chat.loadDatabasesFailed'))
      })
  }, [selectedDatasource, t])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const datasourceWithDb = selectedDatasource
    ? { ...selectedDatasource, database: selectedDatabase ?? undefined }
    : null

  const handleSend = useCallback((overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim()
    if (!text || sending) return
    if (!selectedDatasource) {
      setStreamError(t('chat.errNeedDatasource'))
      return
    }
    if (!selectedDatabase) {
      setStreamError(t('chat.errNeedDatabase'))
      return
    }

    if (!overrideText) setInputValue('')
    setStreamError(undefined)

    const userMsg: DisplayMessage = {
      id: nextId(),
      role: 'user',
      content: text,
    }
    setMessages((prev) => [...prev, userMsg])

    const assistantId = nextId()
    const assistantMsg: DisplayMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    }
    setMessages((prev) => [...prev, assistantMsg])
    accumulatedRef.current = ''
    progressLinesRef.current = []

    setSending(true)
    onStatusChange?.(true)

    const apiMessages: ChatMessage[] = [
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: text },
    ]

    const tryStreamFirst = () => {
      streamChat(
        apiMessages,
        {
          onChunk: (chunk) => {
            accumulatedRef.current += chunk
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: accumulatedRef.current, isStreaming: true }
                  : m
              )
            )
          },
          onProgress: (msg) => {
            progressLinesRef.current = [...progressLinesRef.current, msg]
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: accumulatedRef.current,
                      isStreaming: true,
                      progress: progressLinesRef.current,
                    }
                  : m
              )
            )
          },
          onComplete: () => {
            const fullContent = accumulatedRef.current
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: fullContent,
                      isStreaming: false,
                      progress: progressLinesRef.current.length > 0 ? [...progressLinesRef.current] : undefined,
                    }
                  : m
              )
            )
            setSending(false)
            onStatusChange?.(false)
            if (fullContent && onDataUpdate) {
              const parsed = tryParseData(fullContent)
              ;(async () => {
                let merged = [...parsed]
                if (isMetricsAnalysisRequest(text) && selectedDatasource) {
                  try {
                    const chartData = await fetchMetrics(
                      selectedDatasource.host,
                      selectedDatasource.port,
                      extractTimePointFromMessage(text)
                    )
                    merged.push({ type: 'chart', content: chartData, timestamp: Date.now() })
                  } catch {
                    /* keep parsed */
                  }
                }
                if (isConnectionSessionAnalysisRequest(text) && selectedDatasource) {
                  try {
                    const connChart = await fetchConnectionSessionChart(
                      selectedDatasource.host,
                      selectedDatasource.port,
                      selectedDatabase
                    )
                    merged.push({ type: 'chart', content: connChart, timestamp: Date.now() })
                  } catch {
                    /* keep merged */
                  }
                }
                onDataUpdate(merged)
              })()
            }
          },
          onError: (err) => {
            setStreamError(err.message)
            setSending(false)
            onStatusChange?.(false)
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content:
                        m.content ||
                        formatMessage(t('chat.streamFailedFallback'), { message: err.message }),
                      isStreaming: false,
                    }
                  : m
              )
            )
            // Fallback to non-streaming
                sendChat(apiMessages, abortRef.current?.signal, datasourceWithDb)
              .then((reply) => {
                const replyText = reply || ''
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: replyText, isStreaming: false }
                      : m
                  )
                )
                if (replyText && onDataUpdate) {
                  const parsed = tryParseData(replyText)
                  ;(async () => {
                    let merged = [...parsed]
                    if (isMetricsAnalysisRequest(text) && selectedDatasource) {
                      try {
                        const chartData = await fetchMetrics(
                          selectedDatasource.host,
                          selectedDatasource.port,
                          extractTimePointFromMessage(text)
                        )
                        merged.push({ type: 'chart', content: chartData, timestamp: Date.now() })
                      } catch {
                        /* */
                      }
                    }
                    if (isConnectionSessionAnalysisRequest(text) && selectedDatasource) {
                      try {
                        const connChart = await fetchConnectionSessionChart(
                          selectedDatasource.host,
                          selectedDatasource.port,
                          selectedDatabase
                        )
                        merged.push({ type: 'chart', content: connChart, timestamp: Date.now() })
                      } catch {
                        /* */
                      }
                    }
                    onDataUpdate(merged)
                  })()
                }
              })
              .catch((e) => {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: `${m.content}\n\n${t('chat.errorPrefix')}${
                            e instanceof Error ? e.message : String(e)
                          }`,
                          isStreaming: false,
                        }
                      : m
                  )
                )
              })
              .finally(() => {
                setSending(false)
                onStatusChange?.(false)
              })
          },
        },
        abortRef,
        3,
        datasourceWithDb,
        true
      )
    }

    abortRef.current = new AbortController()
    try {
      tryStreamFirst()
    } catch (e) {
      setStreamError(e instanceof Error ? e.message : String(e))
      setSending(false)
      onStatusChange?.(false)
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: `${t('chat.errorPrefix')}${e instanceof Error ? e.message : String(e)}`,
                isStreaming: false,
              }
            : m
        )
      )
    }
  }, [
    inputValue,
    messages,
    sending,
    selectedDatasource,
    selectedDatabase,
    datasourceWithDb,
    onDataUpdate,
    onStatusChange,
    t,
  ])

  // Update data panel when streaming completes - use effect to capture final content
  const lastAssistantRef = useRef<string>('')
  useEffect(() => {
    const assistant = messages.find((m) => m.role === 'assistant' && !m.isStreaming)
    if (assistant && assistant.content && assistant.content !== lastAssistantRef.current) {
      lastAssistantRef.current = assistant.content
      onDataUpdate?.(tryParseData(assistant.content))
    }
  }, [messages, onDataUpdate])

  return (
    <div className={classes.panel}>
      <div className={classes.header}>{t('chat.title')}</div>
      <div className={classes.messages}>
        {messages.length === 0 && (
          <div
            style={{
              color: tokens.colorNeutralForeground3,
              fontSize: '13px',
              textAlign: 'center',
              padding: '24px 16px',
            }}
          >
            {t('chat.empty.line1')}
            <br />
            {t('chat.empty.line2')}
          </div>
        )}
        {messages.map((m, idx) => {
          const prevUser = idx > 0 && messages[idx - 1]?.role === 'user' ? messages[idx - 1] : null
          const isDataQueryAssistant =
            m.role === 'assistant' && prevUser && isDataQueryIntent(prevUser.content)
          const hasTableOnly =
            parseAllMarkdownTables(m.content ?? '').length > 0 && !stripMarkdownTables(m.content ?? '')
          const hideTableInChat = isDataQueryAssistant && (m.isStreaming || hasTableOnly)
          const displayContent = hideTableInChat
            ? m.isStreaming
              ? t('chat.querying')
              : t('chat.queryDone')
            : m.content
          return (
            <div key={m.id} className={classes.message}>
              <div
                className={`${classes.messageIcon} ${
                  m.role === 'user' ? classes.messageIconUser : classes.messageIconAssistant
                }`}
              >
                {m.role === 'user' ? <PersonRegular /> : <BotRegular />}
              </div>
              <div
                className={classes.messageContent}
                data-msg-id={m.id}
              >
                {m.role === 'assistant' && m.progress && m.progress.length > 0 && (
                  <div
                    style={{
                      fontSize: 12,
                      color: tokens.colorNeutralForeground3,
                      marginBottom: displayContent ? 8 : 0,
                    }}
                  >
                    {m.progress.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                )}
                {displayContent ? (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      a: ({ href, children }) => (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {displayContent}
                  </ReactMarkdown>
                ) : (
                  m.isStreaming ? '…' : ''
                )}
                {m.isStreaming && <Spinner size="tiny" style={{ marginLeft: 8 }} />}
              </div>
            </div>
          )
        })}
        {streamError && (
          <div style={{ color: tokens.colorStatusDangerForeground1, fontSize: 12 }}>
            {streamError}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className={classes.datasourceRow}>
        <span className={classes.datasourceLabel}>{t('chat.type')}</span>
        <Dropdown
          className={classes.typeSelect}
          placeholder={t('chat.selectType')}
          value={types.find((t) => t.code === selectedType)?.name ?? selectedType}
          selectedOptions={[selectedType]}
          onOptionSelect={(_, data) => {
            const code = data.optionValue as string
            if (code) setSelectedType(code)
          }}
          disabled={types.length === 0}
          appearance="outline"
        >
          {types.map((tp) => (
            <Option key={tp.code} value={tp.code} text={tp.name}>
              {tp.name}
            </Option>
          ))}
        </Dropdown>
        <span className={classes.datasourceLabel} style={{ marginLeft: 8 }}>
          <DatabaseRegular />
          {t('chat.datasource')}
        </span>
        <Dropdown
          className={classes.datasourceSelect}
          placeholder={datasourceError || t('chat.selectDatasource')}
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
          onOptionSelect={(_, data) => {
            const key = data.optionValue as string
            if (!key) return
            const ds = filteredDatasources.find(
              (d) => `${d.name}|${d.host}|${d.port}` === key
            )
            setSelectedDatasource(ds ?? null)
            setStreamError(undefined)
          }}
          disabled={!!datasourceError || filteredDatasources.length === 0}
          appearance="outline"
        >
          {filteredDatasources.map((d) => {
            const label = `${d.name} (${d.host}:${d.port})`
            return (
              <Option
                key={label}
                value={`${d.name}|${d.host}|${d.port}`}
                text={label}
              >
                {label}
              </Option>
            )
          })}
        </Dropdown>
        <span className={classes.datasourceLabel} style={{ marginLeft: 8 }}>
          {t('chat.database')}
        </span>
        <Dropdown
          className={classes.databaseSelect}
          placeholder={
            databaseError ||
            (selectedDatasource ? t('chat.selectDatabase') : t('chat.selectDatasourceFirst'))
          }
          value={selectedDatabase ?? ''}
          selectedOptions={selectedDatabase ? [selectedDatabase] : []}
          onOptionSelect={(_, data) => {
            const db = data.optionValue as string
            setSelectedDatabase(db ?? null)
            setStreamError(undefined)
          }}
          disabled={!selectedDatasource || !!databaseError || databases.length === 0}
          appearance="outline"
        >
          {databases.map((db) => (
            <Option key={db} value={db} text={db}>
              {db}
            </Option>
          ))}
        </Dropdown>
      </div>
      <div className={classes.quickPromptsRow}>
        {quickPrompts.map((prompt) => (
          <Button
            key={prompt}
            className={classes.quickPromptBtn}
            size="small"
            appearance="subtle"
            onClick={() => handleSend(prompt)}
            disabled={sending || !selectedDatasource || !selectedDatabase}
          >
            {prompt}
          </Button>
        ))}
      </div>
      <div className={classes.inputRow}>
        <Textarea
          className={classes.input}
          placeholder={t('chat.inputPlaceholder')}
          value={inputValue}
          onChange={(_, d) => setInputValue(d.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          disabled={sending}
          resize="vertical"
          appearance="outline"
        />
        <Button
          className={classes.sendBtn}
          appearance="primary"
          icon={sending ? <Spinner size="tiny" /> : <ArrowRightRegular />}
          onClick={() => handleSend()}
          disabled={sending || !inputValue.trim() || !selectedDatasource}
        >
          {t('chat.send')}
        </Button>
      </div>
    </div>
  )
}
