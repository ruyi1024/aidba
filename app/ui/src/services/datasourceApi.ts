/**
 * 数据源 API - 获取数据源列表、类型及配置管理
 */

export interface Datasource {
  name: string
  host: string
  port: number
  datasourceType?: string
}

export interface DatasourceConfigItem {
  id: string
  name: string
  host: string
  port: number
  datasourceType: string
  enable: boolean
}

export interface DatasourceConfigDetail extends DatasourceConfigItem {
  user: string
}

export interface DatasourceTypeItem {
  id: string
  code: string
  name: string
  defaultPort: number
  sortOrder: number
}

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

function httpDetail(errBody: unknown, fallback: string): string {
  if (!errBody || typeof errBody !== 'object') return fallback
  const detail = (errBody as { detail?: unknown }).detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const parts = detail.map((d) => {
      if (d && typeof d === 'object' && 'msg' in d) return String((d as { msg: unknown }).msg)
      return String(d)
    })
    return parts.join('; ') || fallback
  }
  return fallback
}

/** 获取数据源列表（用于对话、SQL 执行等，仅启用） */
export async function fetchDatasources(): Promise<Datasource[]> {
  const url = `${apiOrigin}/api/v1/datasources`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`获取数据源失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: unknown) => {
    const o = d as Record<string, unknown>
    return {
      name: String(o?.name ?? ''),
      host: String(o?.host ?? ''),
      port: Number(o?.port ?? 3306),
      datasourceType: String(o?.datasourceType ?? 'mysql'),
    } as Datasource
  })
}

/** 获取数据源类型列表（MySQL、GreatSQL 等） */
export async function fetchDatasourceTypes(): Promise<DatasourceTypeItem[]> {
  const res = await fetch(`${apiOrigin}/api/v1/datasource-types`)
  if (!res.ok) {
    throw new Error(`获取数据源类型失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => ({
    id: String(d?.id ?? ''),
    code: String(d?.code ?? ''),
    name: String(d?.name ?? ''),
    defaultPort: Number(d?.defaultPort ?? 3306),
    sortOrder: Number(d?.sortOrder ?? 0),
  }))
}

/** 获取数据源配置列表（含禁用，用于配置管理） */
export async function fetchDatasourceConfigs(): Promise<DatasourceConfigItem[]> {
  const res = await fetch(`${apiOrigin}/api/v1/config/datasources`)
  if (!res.ok) {
    throw new Error(`获取数据源列表失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => ({
    id: String(d?.id ?? ''),
    name: String(d?.name ?? ''),
    host: String(d?.host ?? ''),
    port: Number(d?.port ?? 3306),
    datasourceType: String(d?.datasourceType ?? 'mysql'),
    enable: Boolean(d?.enable),
  }))
}

/** 获取数据源详情（编辑用） */
export async function fetchDatasourceDetail(id: string): Promise<DatasourceConfigDetail> {
  const res = await fetch(`${apiOrigin}/api/v1/config/datasources/${id}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `获取失败：${res.statusText}`)
  }
  const d = (await res.json()) as Record<string, unknown>
  return {
    id: String(d?.id ?? id),
    name: String(d?.name ?? ''),
    host: String(d?.host ?? ''),
    port: Number(d?.port ?? 3306),
    user: String(d?.user ?? ''),
    datasourceType: String(d?.datasourceType ?? 'mysql'),
    enable: Boolean(d?.enable),
  }
}

/** 新增数据源 */
export async function createDatasource(
  item: Omit<DatasourceConfigItem, 'id'> & { user: string; password: string }
): Promise<DatasourceConfigItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/datasources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      host: item.host,
      port: item.port,
      user: item.user,
      password: item.password,
      datasourceType: item.datasourceType ?? 'mysql',
      enable: item.enable ?? true,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `创建失败：${res.statusText}`))
  }
  const d = (await res.json()) as Record<string, unknown>
  return {
    id: String(d?.id ?? ''),
    name: String(d?.name ?? ''),
    host: String(d?.host ?? ''),
    port: Number(d?.port ?? 3306),
    datasourceType: String(d?.datasourceType ?? 'mysql'),
    enable: Boolean(d?.enable),
  }
}

/** 更新数据源 */
export async function updateDatasource(
  id: string,
  item: Omit<DatasourceConfigItem, 'id'> & { user: string; password?: string }
): Promise<DatasourceConfigItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/datasources/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      host: item.host,
      port: item.port,
      user: item.user,
      password: item.password ?? '',
      datasourceType: item.datasourceType ?? 'mysql',
      enable: item.enable ?? true,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `更新失败：${res.statusText}`))
  }
  const d = (await res.json()) as Record<string, unknown>
  return {
    id: String(d?.id ?? id),
    name: String(d?.name ?? ''),
    host: String(d?.host ?? ''),
    port: Number(d?.port ?? 3306),
    datasourceType: String(d?.datasourceType ?? 'mysql'),
    enable: Boolean(d?.enable),
  }
}

/** 删除数据源 */
export async function deleteDatasource(id: string): Promise<void> {
  const res = await fetch(`${apiOrigin}/api/v1/config/datasources/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `删除失败：${res.statusText}`)
  }
}
