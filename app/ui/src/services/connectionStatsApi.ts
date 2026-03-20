/**
 * 连接会话分析 - 右侧柱状图数据
 */
import type { ConnectionChartData } from '../types/workbench'

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

export async function fetchConnectionSessionChart(
  host: string,
  port: number,
  database?: string | null
): Promise<ConnectionChartData> {
  const params = new URLSearchParams({ host, port: String(port) })
  if (database) params.set('database', database)
  const res = await fetch(`${apiOrigin}/api/v1/connection-stats?${params.toString()}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const msg = (err as { detail?: string })?.detail ?? res.statusText
    return {
      kind: 'connection',
      host,
      port,
      maxConnections: 0,
      threadsConnected: 0,
      activeSessions: 0,
      waitingSessions: 0,
      availableConnections: 0,
      usagePercent: 0,
      availablePercent: 0,
      error: msg,
    }
  }
  const d = (await res.json()) as Record<string, unknown>
  return {
    kind: 'connection',
    host: String(d?.host ?? host),
    port: Number(d?.port ?? port),
    maxConnections: Number(d?.maxConnections ?? 0),
    threadsConnected: Number(d?.threadsConnected ?? 0),
    activeSessions: Number(d?.activeSessions ?? 0),
    waitingSessions: Number(d?.waitingSessions ?? 0),
    availableConnections: Number(d?.availableConnections ?? 0),
    usagePercent: Number(d?.usagePercent ?? 0),
    availablePercent: Number(d?.availablePercent ?? 0),
  }
}
