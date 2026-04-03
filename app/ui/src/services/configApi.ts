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

export interface LlmDefaultsResponse {
  workbenchModelId: string | null
  sqlPerformanceModelId: string | null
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

// ========== 邮箱（SMTP）配置 ==========

export interface EmailConfigResponse {
  smtpHost: string
  smtpPort: string
  email: string
  hasPassword: boolean
}

export async function fetchEmailConfig(): Promise<EmailConfigResponse> {
  const res = await fetch(`${apiOrigin}/api/v1/config/email`)
  if (!res.ok) {
    throw new Error(`加载邮箱配置失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    smtpHost: String(data?.smtpHost ?? ''),
    smtpPort: String(data?.smtpPort ?? '465'),
    email: String(data?.email ?? ''),
    hasPassword: Boolean(data?.hasPassword),
  }
}

export async function saveEmailConfig(payload: {
  smtpHost: string
  smtpPort: string
  email: string
  password: string
}): Promise<EmailConfigResponse> {
  const res = await fetch(`${apiOrigin}/api/v1/config/email`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      smtpHost: payload.smtpHost,
      smtpPort: payload.smtpPort,
      email: payload.email,
      password: payload.password,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `保存失败：${res.statusText}`))
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    smtpHost: String(data?.smtpHost ?? ''),
    smtpPort: String(data?.smtpPort ?? '465'),
    email: String(data?.email ?? ''),
    hasPassword: Boolean(data?.hasPassword),
  }
}

export async function fetchLlmDefaults(): Promise<LlmDefaultsResponse> {
  const res = await fetch(`${apiOrigin}/api/v1/config/llm-defaults`)
  if (!res.ok) {
    throw new Error(`加载场景默认模型失败：${res.statusText}`)
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    workbenchModelId:
      data.workbenchModelId != null && String(data.workbenchModelId).trim()
        ? String(data.workbenchModelId)
        : null,
    sqlPerformanceModelId:
      data.sqlPerformanceModelId != null && String(data.sqlPerformanceModelId).trim()
        ? String(data.sqlPerformanceModelId)
        : null,
  }
}

export async function saveLlmDefaults(payload: {
  workbenchModelId: string
  sqlPerformanceModelId: string
}): Promise<LlmDefaultsResponse> {
  const res = await fetch(`${apiOrigin}/api/v1/config/llm-defaults`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workbenchModelId: payload.workbenchModelId,
      sqlPerformanceModelId: payload.sqlPerformanceModelId,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `保存失败：${res.statusText}`))
  }
  const data = (await res.json()) as Record<string, unknown>
  return {
    workbenchModelId:
      data.workbenchModelId != null && String(data.workbenchModelId).trim()
        ? String(data.workbenchModelId)
        : null,
    sqlPerformanceModelId:
      data.sqlPerformanceModelId != null && String(data.sqlPerformanceModelId).trim()
        ? String(data.sqlPerformanceModelId)
        : null,
  }
}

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
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `创建失败：${res.statusText}`))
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
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(httpDetail(err, `更新失败：${res.statusText}`))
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

export interface ScheduledTaskLogItem {
  id: string
  taskId: string
  taskName: string
  scriptPath: string
  startTime: string
  endTime: string
  status: string
  executeLog: string
  durationMs: number | null
  gmtCreate: string
}

export async function fetchScheduledTaskLogs(
  taskId: string,
  limit = 100
): Promise<ScheduledTaskLogItem[]> {
  const q = new URLSearchParams({ limit: String(limit) })
  const res = await fetch(`${apiOrigin}/api/v1/config/tasks/${taskId}/logs?${q}`)
  if (!res.ok) {
    throw new Error(`获取执行记录失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => ({
    id: String(d?.id ?? ''),
    taskId: String(d?.taskId ?? ''),
    taskName: String(d?.taskName ?? ''),
    scriptPath: String(d?.scriptPath ?? ''),
    startTime: String(d?.startTime ?? ''),
    endTime: String(d?.endTime ?? ''),
    status: String(d?.status ?? ''),
    executeLog: String(d?.executeLog ?? ''),
    durationMs: d?.durationMs != null && d.durationMs !== '' ? Number(d.durationMs) : null,
    gmtCreate: String(d?.gmtCreate ?? ''),
  }))
}
