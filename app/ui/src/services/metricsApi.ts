/**
 * 指标 API - 获取 mysql_metrics 时序数据用于趋势图
 */
import type { MetricsChartData } from '../types/workbench'

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

/**
 * 从用户消息中提取时间点，用于查询该时间前后 5 分钟数据。
 * 支持格式：2025-03-16 10:30、10:30、10点30 等
 */
export function extractTimePointFromMessage(message: string): string | undefined {
  if (!message?.trim()) return undefined
  const m = message.trim()
  // 2025-03-16 10:30:00 或 2025-03-16 10:30
  const full = m.match(/(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  if (full) {
    const [, date, h, min, sec] = full
    return `${date} ${h.padStart(2, '0')}:${min}${sec ? ':' + sec.padStart(2, '0') : ':00'}`
  }
  // 仅 10:30 或 10:30:00 - 使用今天
  const timeOnly = m.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  if (timeOnly) {
    const [, h, min, sec] = timeOnly
    const today = new Date().toISOString().slice(0, 10)
    return `${today} ${h.padStart(2, '0')}:${min}${sec ? ':' + sec.padStart(2, '0') : ':00'}`
  }
  // 10点30、10点30分（有时有分）
  const cnWithMin = m.match(/(\d{1,2})点(\d{1,2})分?/)
  if (cnWithMin) {
    const today = new Date().toISOString().slice(0, 10)
    return `${today} ${cnWithMin[1].padStart(2, '0')}:${cnWithMin[2].padStart(2, '0')}:00`
  }
  // 15点、10点（仅小时，分钟默认 00）
  const cnHourOnly = m.match(/(\d{1,2})点(?!\d)/)
  if (cnHourOnly) {
    const today = new Date().toISOString().slice(0, 10)
    return `${today} ${cnHourOnly[1].padStart(2, '0')}:00:00`
  }
  return undefined
}

export async function fetchMetrics(
  host: string,
  port: number,
  timePoint?: string
): Promise<MetricsChartData> {
  const params = new URLSearchParams({ host, port: String(port) })
  if (timePoint) params.set('time_point', timePoint)
  const url = `${apiOrigin}/api/v1/metrics?${params.toString()}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`获取指标失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    host: String(data?.host ?? host),
    port: Number(data?.port ?? port),
    times: Array.isArray(data?.times) ? (data.times as string[]) : [],
    datasets: Array.isArray(data?.datasets)
      ? (data.datasets as MetricsChartData['datasets'])
      : [],
    error: data?.error ? String(data.error) : undefined,
  }
}
