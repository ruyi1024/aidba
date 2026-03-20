/** Structured data for DataStatusPanel */
export interface DataTable {
  columns: string[]
  rows: Record<string, unknown>[]
}

/** 指标时序数据，用于趋势图 */
export interface MetricsChartData {
  host: string
  port: number
  times: string[]
  datasets: Array<{
    metricKey: string
    metricName: string
    values: number[]
  }>
  error?: string
}

/** 连接会话分析柱状图数据 */
export interface ConnectionChartData {
  kind: 'connection'
  host: string
  port: number
  maxConnections: number
  threadsConnected: number
  activeSessions: number
  waitingSessions: number
  availableConnections: number
  usagePercent: number
  availablePercent: number
  error?: string
}

export interface ExecutionResult {
  type: 'status' | 'table' | 'text' | 'error' | 'chart'
  content: string | DataTable | MetricsChartData | ConnectionChartData
  timestamp?: number
}

export type WorkbenchStatus = 'idle' | 'running' | 'success' | 'error'
