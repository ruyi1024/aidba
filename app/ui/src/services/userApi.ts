/**
 * 用户配置 API
 */

export interface UserItem {
  id: string
  username: string
  chineseName: string
  admin: boolean
  remark: string
  createdAt: string
  updatedAt: string
  lastLogin: string
}

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

function toUserItem(d: Record<string, unknown>): UserItem {
  return {
    id: String(d?.id ?? ''),
    username: String(d?.username ?? ''),
    chineseName: String(d?.chineseName ?? ''),
    admin: Boolean(d?.admin),
    remark: String(d?.remark ?? ''),
    createdAt: String(d?.createdAt ?? ''),
    updatedAt: String(d?.updatedAt ?? ''),
    lastLogin: String(d?.lastLogin ?? ''),
  }
}

export async function fetchUsers(): Promise<UserItem[]> {
  const res = await fetch(`${apiOrigin}/api/v1/config/users`)
  if (!res.ok) {
    throw new Error(`获取用户列表失败：${res.statusText}`)
  }
  const data = await res.json()
  if (!Array.isArray(data)) return []
  return data.map((d: Record<string, unknown>) => toUserItem(d))
}

export async function fetchUserDetail(id: string): Promise<UserItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/users/${id}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `获取失败：${res.statusText}`)
  }
  const d = (await res.json()) as Record<string, unknown>
  return toUserItem(d)
}

export async function createUser(item: {
  username: string
  password: string
  chineseName?: string
  admin?: boolean
  remark?: string
}): Promise<UserItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: item.username,
      password: item.password,
      chineseName: item.chineseName ?? '',
      admin: item.admin ?? false,
      remark: item.remark ?? '',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `创建失败：${res.statusText}`)
  }
  const d = (await res.json()) as Record<string, unknown>
  return toUserItem(d)
}

export async function updateUser(
  id: string,
  item: {
    username: string
    password?: string
    chineseName?: string
    admin?: boolean
    remark?: string
  }
): Promise<UserItem> {
  const res = await fetch(`${apiOrigin}/api/v1/config/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: item.username,
      password: item.password ?? '',
      chineseName: item.chineseName ?? '',
      admin: item.admin ?? false,
      remark: item.remark ?? '',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `更新失败：${res.statusText}`)
  }
  const d = (await res.json()) as Record<string, unknown>
  return toUserItem(d)
}

export async function deleteUser(id: string): Promise<void> {
  const res = await fetch(`${apiOrigin}/api/v1/config/users/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string })?.detail ?? `删除失败：${res.statusText}`)
  }
}
