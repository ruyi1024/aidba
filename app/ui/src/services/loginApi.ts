/**
 * 登录 API - 校验 users 表
 */

export interface LoginUser {
  id: string
  username: string
  chineseName: string
  admin: boolean
  remark: string
}

const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? ''

export async function login(username: string, password: string): Promise<LoginUser> {
  const res = await fetch(`${apiOrigin}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.trim(), password }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const msg = (err as { detail?: string })?.detail ?? '账号或密码错误'
    throw new Error(msg)
  }
  const d = (await res.json()) as Record<string, unknown>
  return {
    id: String(d?.id ?? ''),
    username: String(d?.username ?? ''),
    chineseName: String(d?.chineseName ?? ''),
    admin: Boolean(d?.admin),
    remark: String(d?.remark ?? ''),
  }
}
