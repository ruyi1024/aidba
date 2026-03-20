/**
 * 配置 API - 模型、邮箱、任务等配置
 */

export interface ModelItem {
  id: string
  name: string
  apiBase: string
  apiKey: string
  modelName: string
  isDefault?: boolean
}

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

export async function fetchModels(): Promise<ModelItem[]> {
  const res = await fetch(`${apiOrigin}/api/v1/config/models`)
  if (!res.ok) {
    throw new Error(`获取模型列表失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => ({
    id: String(d?.id ?? ''),
    name: String(d?.name ?? ''),
    apiBase: String(d?.apiBase ?? ''),
    apiKey: String(d?.apiKey ?? ''),
    modelName: String(d?.modelName ?? ''),
    isDefault: Boolean(d?.isDefault),
  }))
}

export async function createModel(item: Omit<ModelItem, 'id'>): Promise<ModelItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/models`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      apiBase: item.apiBase,
      apiKey: item.apiKey ?? '',
      modelName: item.modelName,
      isDefault: item.isDefault ?? false,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `创建失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    id: String(data?.id ?? ''),
    name: String(data?.name ?? ''),
    apiBase: String(data?.apiBase ?? ''),
    apiKey: String(data?.apiKey ?? ''),
    modelName: String(data?.modelName ?? ''),
    isDefault: Boolean(data?.isDefault),
  }
}

export async function updateModel(id: string, item: Omit<ModelItem, 'id'>): Promise<ModelItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/models/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      apiBase: item.apiBase,
      apiKey: item.apiKey ?? '',
      modelName: item.modelName,
      isDefault: item.isDefault ?? false,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `更新失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    id: String(data?.id ?? id),
    name: String(data?.name ?? ''),
    apiBase: String(data?.apiBase ?? ''),
    apiKey: String(data?.apiKey ?? ''),
    modelName: String(data?.modelName ?? ''),
    isDefault: Boolean(data?.isDefault),
  }
}

export async function deleteModel(id: string): Promise<void> {
  const res = await fetch(`${apiOrigin}/api/v1/config/models/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `删除失败：${res.statusText}`)
  }
}

// ========== 定时任务配置 ==========

export interface ScheduledTaskItem {
  id: string
  name: string
  scheduleType: 'cron' | 'interval'
  cronExpression: string
  intervalSeconds: number | null
  taskType: string
  scriptPath: string
  enable: boolean
}

export async function fetchScheduledTasks(): Promise<ScheduledTaskItem[]> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks`)
  if (!res.ok) {
    throw new Error(`获取任务列表失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => ({
    id: String(d?.id ?? ''),
    name: String(d?.name ?? ''),
    scheduleType: (d?.scheduleType === 'interval' ? 'interval' : 'cron') as 'cron' | 'interval',
    cronExpression: String(d?.cronExpression ?? ''),
    intervalSeconds: d?.intervalSeconds != null ? Number(d.intervalSeconds) : null,
    taskType: String(d?.taskType ?? 'inspection'),
    scriptPath: String(d?.scriptPath ?? ''),
    enable: Boolean(d?.enable),
  }))
}

export async function fetchTaskScripts(): Promise<string[]> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks/scripts`)
  if (!res.ok) {
    throw new Error(`获取脚本列表失败：${res.statusText}`)
  }
  const data = await res.json()
  return Array.isArray(data) ? data.map((s: unknown) => String(s ?? '')) : []
}

export async function createScheduledTask(
  item: Omit<ScheduledTaskItem, 'id'>
): Promise<ScheduledTaskItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      scheduleType: item.scheduleType,
      cronExpression: item.scheduleType === 'cron' ? item.cronExpression : '',
      intervalSeconds: item.scheduleType === 'interval' ? item.intervalSeconds : null,
      taskType: item.taskType,
      scriptPath: item.scriptPath ?? '',
      enable: item.enable,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `创建失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    id: String(data?.id ?? ''),
    name: String(data?.name ?? ''),
    scheduleType: (data?.scheduleType === 'interval' ? 'interval' : 'cron') as 'cron' | 'interval',
    cronExpression: String(data?.cronExpression ?? ''),
    intervalSeconds: data?.intervalSeconds != null ? Number(data.intervalSeconds) : null,
    taskType: String(data?.taskType ?? 'inspection'),
    scriptPath: String(data?.scriptPath ?? ''),
    enable: Boolean(data?.enable),
  }
}

export async function updateScheduledTask(
  id: string,
  item: Omit<ScheduledTaskItem, 'id'>
): Promise<ScheduledTaskItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: item.name,
      scheduleType: item.scheduleType,
      cronExpression: item.scheduleType === 'cron' ? item.cronExpression : '',
      intervalSeconds: item.scheduleType === 'interval' ? item.intervalSeconds : null,
      taskType: item.taskType,
      scriptPath: item.scriptPath ?? '',
      enable: item.enable,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `更新失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    id: String(data?.id ?? id),
    name: String(data?.name ?? ''),
    scheduleType: (data?.scheduleType === 'interval' ? 'interval' : 'cron') as 'cron' | 'interval',
    cronExpression: String(data?.cronExpression ?? ''),
    intervalSeconds: data?.intervalSeconds != null ? Number(data.intervalSeconds) : null,
    taskType: String(data?.taskType ?? 'inspection'),
    scriptPath: String(data?.scriptPath ?? ''),
    enable: Boolean(data?.enable),
  }
}

export async function deleteScheduledTask(id: string): Promise<void> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `删除失败：${res.statusText}`)
  }
}

export async function runScheduledTask(id: string): Promise<void> {
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks/${id}/run`, {
    method: 'POST',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `执行失败：${res.statusText}`)
  }
}
