/**
 * SQL 性能分析日志 API
 */

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

export interface SqlPerformanceRecord {
  id: number
  host: string
  port: number
  db_name: string
  sql_text: string
  result: string | null
  accuracy: number | null
  user_id: string | null
  gmt_create: string
}

export async function fetchSqlPerformanceRecords(
  limit = 100
): Promise<SqlPerformanceRecord[]> {
  const url = `${apiOrigin}/api/v1/sql-performance-records?limit=${limit}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`获取 SQL 性能分析日志失败：${res.statusText}`)
  }
  const data = await res.json()
  return Array.isArray(data) ? data : []
}
