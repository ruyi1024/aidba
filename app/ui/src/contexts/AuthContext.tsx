import { createContext, useCallback, useContext, useState } from 'react'
import { login as loginApi } from '../services/loginApi'

const AUTH_KEY = 'aidba_auth'
const AUTH_USER_KEY = 'aidba_auth_user'
const AUTH_ADMIN_KEY = 'aidba_auth_admin'

function getStoredAuth(): { ok: boolean; username: string; isAdmin: boolean } {
  try {
    const v = localStorage.getItem(AUTH_KEY)
    const u = localStorage.getItem(AUTH_USER_KEY)
    const admin = localStorage.getItem(AUTH_ADMIN_KEY)
    return {
      ok: v === '1' || v === 'true',
      username: u || '',
      isAdmin: admin === '1' || admin === 'true',
    }
  } catch {
    return { ok: false, username: '', isAdmin: false }
  }
}

type AuthContextValue = {
  isLoggedIn: boolean
  username: string
  /** 仅管理员可访问配置菜单与 /settings */
  isAdmin: boolean
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState(getStoredAuth)

  const login = useCallback(async (username: string, password: string) => {
    try {
      const user = await loginApi(username, password)
      const displayName = user.chineseName || user.username
      localStorage.setItem(AUTH_KEY, '1')
      localStorage.setItem(AUTH_USER_KEY, displayName)
      localStorage.setItem(AUTH_ADMIN_KEY, user.admin ? '1' : '0')
      setAuth({ ok: true, username: displayName, isAdmin: user.admin })
      return { ok: true }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '账号或密码错误'
      return { ok: false, error: msg }
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
    localStorage.removeItem(AUTH_ADMIN_KEY)
    setAuth({ ok: false, username: '', isAdmin: false })
  }, [])

  return (
    <AuthContext.Provider
      value={{ isLoggedIn: auth.ok, username: auth.username, isAdmin: auth.isAdmin, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
