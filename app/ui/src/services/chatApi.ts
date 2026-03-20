import { EventSourceMessage, fetchEventSource } from '@microsoft/fetch-event-source'
import { FatalError, RetriableError } from '../types/error'

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''
const chatApiUrl = `${apiOrigin}/api/v1/chat`
const isDemoMode = import.meta.env.VITE_CHAT_DEMO === 'true'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface Datasource {
  name: string
  host: string
  port: number
  database?: string
}

export interface ChatStreamCallbacks {
  onChunk: (chunk: string) => void
  onComplete: () => void
  onError: (err: Error) => void
  onProgress?: (message: string) => void
}

/** SQL 性能分析流水线返回的评分与问题摘要 */
export interface SqlPerfMeta {
  score: number | null
  issues: string[]
}

export type SqlPerformanceStreamCallbacks = ChatStreamCallbacks & {
  onSqlPerfMeta?: (meta: SqlPerfMeta) => void
}

/** 去掉模型输出中的机器解析注释，便于展示 */
export function stripSqlPerfMachineTags(text: string): string {
  return text.replace(/\n?<!--AIDBA_SQL_(?:SCORE|ISSUES):[\s\S]*?-->/g, '').trim()
}

/** 从完整分析文本解析评分（流式结束后兜底） */
export function parseSqlPerfMetaFromText(text: string): SqlPerfMeta {
  const scoreM = text.match(/<!--AIDBA_SQL_SCORE:\s*(\d+)\s*-->/)
  let score: number | null = null
  if (scoreM) {
    const v = parseInt(scoreM[1], 10)
    if (!Number.isNaN(v)) score = Math.max(0, Math.min(10, v))
  }
  const issuesM = text.match(/<!--AIDBA_SQL_ISSUES:\s*([\s\S]*?)-->/)
  let issues: string[] = []
  if (issuesM) {
    const raw = (issuesM[1] ?? '').trim()
    const emptyIssues = /^(\s*|无|none|n\/a|na|-|—|nil|null)$/i.test(raw)
    if (raw && !emptyIssues) {
      issues = raw
        .split(/[;；]/)
        .map((x) => x.trim())
        .filter(Boolean)
    }
  }
  return { score, issues }
}

class AbortedError extends Error {}

async function getErrorMessage(response: Response): Promise<string> {
  let message = `接口错误（${response.statusText}）：`
  const errorText = await response.text()
  if (errorText) {
    try {
      const errorJson = JSON.parse(errorText)
      if (typeof errorJson?.detail === 'string') {
        message += errorJson.detail
      } else if (errorJson?.message) {
        message += errorJson.message
      } else {
        message += '发生未知错误，请稍后重试。'
      }
    } catch {
      message += '发生未知错误，请稍后重试。'
    }
  } else {
    message += '发生未知错误，请稍后重试。'
  }
  return message
}

/**
 * Demo mode: mock response when no backend
 */
function getDemoResponse(messages: ChatMessage[]): string {
  const last = messages[messages.length - 1]?.content ?? ''
  if (last.includes('表') || last.toLowerCase().includes('table') || last.toLowerCase().includes('select')) {
    return `查询结果：\n\n| 名称 | 值 |\n|------|-----|\n| 状态 | 正常 |\n| 连接数 | 42 |`
  }
  return `收到您的消息：「${last}」\n\n（演示模式：请配置后端 API /api/v1/chat 以启用真实对话）`
}

/**
 * Non-streaming chat - POST with JSON response
 * @param datasource 可选，指定数据源后 SQL 将在该数据源执行
 */
export async function sendChat(
  messages: ChatMessage[],
  signal?: AbortSignal | undefined,
  datasource?: Datasource | null
): Promise<string> {
  if (isDemoMode) {
    await new Promise((r) => setTimeout(r, 600))
    return getDemoResponse(messages)
  }
  const body: { messages: ChatMessage[]; datasource?: Datasource } = { messages }
  if (datasource) body.datasource = datasource
  const response = await fetch(`${chatApiUrl}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    const msg = await getErrorMessage(response)
    if (response.status === 503) throw new RetriableError(msg)
    throw new FatalError(msg)
  }

  const data = await response.json()
  return data?.content ?? data?.message ?? ''
}

/**
 * 自然语言转 SQL 单次查询 - 从 meta_table/meta_column 获取表结构，生成 SQL 并执行
 */
export async function nl2sql(
  datasource: { name: string; host: string; port: number },
  database: string,
  naturalLanguage: string,
  signal?: AbortSignal
): Promise<string> {
  const response = await fetch(`${chatApiUrl}/nl2sql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      datasource,
      database,
      natural_language: naturalLanguage,
    }),
    signal,
  })
  if (!response.ok) {
    const msg = await getErrorMessage(response)
    throw new Error(msg)
  }
  const data = await response.json()
  return data?.content ?? ''
}

/**
 * Streaming chat via SSE - use when API supports text/event-stream
 * @param datasource 可选，指定数据源后 SQL 将在该数据源执行
 * @param progress 是否请求工具执行进度（需后端支持）
 * @param recordPerformance 是否将分析结果写入 sql_performance_record
 */
export function streamChat(
  messages: ChatMessage[],
  callbacks: ChatStreamCallbacks,
  abortControllerRef: { current?: AbortController },
  maxRetries = 3,
  datasource?: Datasource | null,
  progress = false,
  recordPerformance = false
): void {
  if (isDemoMode) {
    const text = getDemoResponse(messages)
    let i = 0
    const iv = setInterval(() => {
      if (i >= text.length) {
        clearInterval(iv)
        callbacks.onComplete()
        return
      }
      callbacks.onChunk(text[i])
      i++
    }, 20)
    return
  }

  let retries = 0

  async function startStream() {
    abortControllerRef.current = abortControllerRef.current ?? new AbortController()

    const body: {
      messages: ChatMessage[]
      datasource?: Datasource
      progress?: boolean
      record_performance?: boolean
    } = { messages }
    if (datasource) body.datasource = datasource
    if (progress) body.progress = true
    if (recordPerformance) body.record_performance = true
    fetchEventSource(`${chatApiUrl}/stream`, {
      signal: abortControllerRef.current.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      async onopen(response) {
        if (abortControllerRef.current?.signal.aborted) {
          throw new AbortedError()
        }
        if (!response.ok) {
          const message = await getErrorMessage(response)
          if (response.status === 503) throw new RetriableError(message)
          throw new FatalError(message)
        }
      },
      onmessage(msg) {
        if (msg.data) {
          try {
            const parsed = JSON.parse(msg.data) as { type?: string; content?: string; text?: string }
            if (parsed.type === 'progress' && parsed.content && callbacks.onProgress) {
              callbacks.onProgress(parsed.content)
            } else {
              const text = parsed.content ?? parsed.text ?? msg.data
              if (text) callbacks.onChunk(text)
            }
          } catch {
            callbacks.onChunk(msg.data)
          }
        }
      },
      onclose() {
        callbacks.onComplete()
      },
      onerror(err) {
        if (err instanceof RetriableError && retries < maxRetries) {
          retries++
          startStream()
        } else {
          callbacks.onError(err instanceof Error ? err : new Error(String(err)))
        }
      },
    }).catch((err) => {
      if (err instanceof AbortedError) {
        callbacks.onComplete()
      } else {
        callbacks.onError(err instanceof Error ? err : new Error(String(err)))
      }
    })
  }

  startStream()
}

/**
 * SQL 性能分析专用 SSE：后端固定执行表结构、information_schema、EXPLAIN 后再流式生成结论。
 */
export function streamSqlPerformance(
  sql: string,
  datasource: Datasource,
  callbacks: SqlPerformanceStreamCallbacks,
  abortControllerRef: { current?: AbortController },
  recordPerformance = true,
  maxRetries = 3,
  /** 与界面语言一致；纯 SQL 无中文时决定报告语言 */
  locale: 'en' | 'zh' = 'en'
): void {
  if (isDemoMode) {
    callbacks.onProgress?.('（演示模式）已模拟 EXPLAIN')
    const text =
      '## 演示模式\n\n未连接真实流水线。请配置后端并关闭 VITE_CHAT_DEMO。\n\n<!--AIDBA_SQL_SCORE:5-->\n<!--AIDBA_SQL_ISSUES:演示数据;无真实执行-->'
    let i = 0
    const iv = setInterval(() => {
      if (i >= text.length) {
        clearInterval(iv)
        callbacks.onSqlPerfMeta?.(parseSqlPerfMetaFromText(text))
        callbacks.onComplete()
        return
      }
      callbacks.onChunk(text[i]!)
      i++
    }, 3)
    return
  }

  let retries = 0

  async function startStream() {
    abortControllerRef.current = abortControllerRef.current ?? new AbortController()
    fetchEventSource(`${chatApiUrl}/sql-performance-stream`, {
      signal: abortControllerRef.current.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sql,
        datasource,
        record_performance: recordPerformance,
        locale,
      }),
      async onopen(response) {
        if (abortControllerRef.current?.signal.aborted) {
          throw new AbortedError()
        }
        if (!response.ok) {
          const message = await getErrorMessage(response)
          if (response.status === 503) throw new RetriableError(message)
          throw new FatalError(message)
        }
      },
      onmessage(msg) {
        if (msg.data) {
          try {
            const parsed = JSON.parse(msg.data) as {
              type?: string
              content?: string
              text?: string
              score?: number | null
              issues?: string[]
            }
            if (parsed.type === 'progress' && parsed.content && callbacks.onProgress) {
              callbacks.onProgress(parsed.content)
            } else if (parsed.type === 'sql_perf_meta') {
              callbacks.onSqlPerfMeta?.({
                score: parsed.score ?? null,
                issues: Array.isArray(parsed.issues) ? parsed.issues : [],
              })
            } else {
              const text = parsed.content ?? parsed.text ?? msg.data
              if (text) callbacks.onChunk(text)
            }
          } catch {
            callbacks.onChunk(msg.data)
          }
        }
      },
      onclose() {
        callbacks.onComplete()
      },
      onerror(err) {
        if (err instanceof RetriableError && retries < maxRetries) {
          retries++
          startStream()
        } else {
          callbacks.onError(err instanceof Error ? err : new Error(String(err)))
        }
      },
    }).catch((err) => {
      if (err instanceof AbortedError) {
        callbacks.onComplete()
      } else {
        callbacks.onError(err instanceof Error ? err : new Error(String(err)))
      }
    })
  }

  startStream()
}
