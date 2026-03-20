/**
 * 数据库 API - 根据数据源获取数据库列表
 */

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

export async function fetchDatabases(host: string, port: number): Promise<string[]> {
  const url = `${apiOrigin}/api/v1/databases?host=${encodeURIComponent(host)}&port=${port}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`获取数据库列表失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: unknown) => String(d ?? ''))
}
