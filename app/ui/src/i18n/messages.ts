import {
  CHAT_MESSAGES,
  type ChatMessageKey,
} from './chatLocale'
import {
  SQL_PERF_MESSAGES,
  type SqlPerfMessageKey,
} from './sqlPerformanceLocale'
import {
  SETTINGS_MESSAGES,
  type SettingsMessageKey,
} from './settingsLocale'
import {
  DATA_PANEL_MESSAGES,
  type DataPanelMessageKey,
} from './workbenchLocale'

export type AppLocale = 'en' | 'zh'

export const LOCALE_STORAGE_KEY = 'aidba-locale'
/** 首次访问默认英文 */
export const DEFAULT_LOCALE: AppLocale = 'en'

export type MessageKey =
  | 'language'
  | 'language.en'
  | 'language.zh'
  | 'app.brandSubtitle'
  | 'nav.sectionWorkbench'
  | 'nav.workbench'
  | 'nav.sqlPerformance'
  | 'nav.settings'
  | 'user.loggedIn'
  | 'user.logout'
  | 'user.logoutTitle'
  | 'sidebar.expand'
  | 'sidebar.collapse'
  | 'page.title.home'
  | 'page.title.sqlPerformance'
  | 'page.title.settings'
  | 'page.title.files'
  | 'page.title.review'
  | 'page.title.inspection'
  | 'page.breadcrumb.review'
  | 'page.breadcrumb.aiQuery'
  | 'page.breadcrumb.sqlPerformance'
  | 'page.breadcrumb.settings'
  | 'page.breadcrumb.files'
  | 'page.breadcrumb.chat'
  | 'page.breadcrumb.inspection'
  | 'workbench.expandData'
  | 'workbench.resizeSplit'
  | 'page.back'
  | 'search.placeholder'
  | 'theme.light'
  | 'theme.dark'
  | 'login.workspaceTitle'
  | 'login.hint'
  | 'login.username'
  | 'login.password'
  | 'login.usernamePlaceholder'
  | 'login.passwordPlaceholder'
  | 'login.submit'
  | 'login.loading'
  | 'login.error'
  | ChatMessageKey
  | SqlPerfMessageKey
  | DataPanelMessageKey
  | SettingsMessageKey

type Messages = Record<MessageKey, Record<AppLocale, string>>

export const MESSAGES: Messages = {
  language: { en: 'Language', zh: '语言' },
  'language.en': { en: 'English', zh: 'English' },
  'language.zh': { en: '中文', zh: '中文' },
  'app.brandSubtitle': {
    en: 'Workbench · AI database assistant',
    zh: '智能工作台 · AI 数据库助手',
  },
  'nav.sectionWorkbench': { en: 'Workbench', zh: '工作台' },
  'nav.workbench': { en: 'AIDBA Workbench', zh: 'AIDBA工作台' },
  'nav.sqlPerformance': { en: 'AI SQL performance', zh: 'AI SQL 性能分析' },
  'nav.settings': { en: 'Settings', zh: '配置' },
  'user.loggedIn': { en: 'Signed in', zh: '已登录' },
  'user.logout': { en: 'Sign out', zh: '退出' },
  'user.logoutTitle': { en: 'Sign out', zh: '退出登录' },
  'sidebar.expand': { en: 'Expand menu', zh: '展开菜单' },
  'sidebar.collapse': { en: 'Collapse menu', zh: '折叠菜单' },
  'page.title.home': { en: 'AIDBA Workbench', zh: 'AIDBA 智能工作台' },
  'page.title.sqlPerformance': { en: 'AI SQL performance', zh: 'AI SQL 性能分析' },
  'page.title.settings': { en: 'Settings', zh: '配置' },
  'page.title.files': { en: 'Document library', zh: '文档库' },
  'page.title.review': { en: 'Smart review', zh: '智能审阅' },
  'page.title.inspection': { en: 'Inspection', zh: '巡检看板' },
  'page.breadcrumb.review': { en: 'Compliance review', zh: '合规审阅' },
  'page.breadcrumb.aiQuery': { en: 'AI query data', zh: 'AI 查询数据' },
  'page.breadcrumb.sqlPerformance': { en: 'SQL performance', zh: 'SQL 性能分析' },
  'page.breadcrumb.settings': { en: 'Settings', zh: '配置' },
  'page.breadcrumb.files': { en: 'Documents', zh: '文档管理' },
  'page.breadcrumb.chat': { en: 'AI chat', zh: 'AI 人机对话' },
  'page.breadcrumb.inspection': { en: 'Inspection', zh: '巡检' },
  'workbench.expandData': { en: 'Expand data panel', zh: '展开数据' },
  'workbench.resizeSplit': {
    en: 'Resize left and right panels',
    zh: '调整左右面板宽度',
  },
  'page.back': { en: '← Back', zh: '← 返回' },
  'search.placeholder': {
    en: 'Search documents, questions…',
    zh: '搜索文档、问题…',
  },
  'theme.light': { en: 'Light', zh: '浅色' },
  'theme.dark': { en: 'Dark', zh: '深色' },
  'login.workspaceTitle': { en: 'AIDBA Workbench', zh: 'AIDBA 智能工作台' },
  'login.hint': { en: 'Please sign in to continue', zh: '请登录后使用' },
  'login.username': { en: 'Account', zh: '账号' },
  'login.password': { en: 'Password', zh: '密码' },
  'login.usernamePlaceholder': { en: 'Enter username', zh: '请输入账号' },
  'login.passwordPlaceholder': { en: 'Enter password', zh: '请输入密码' },
  'login.submit': { en: 'Sign in', zh: '登录' },
  'login.loading': { en: 'Signing in…', zh: '登录中…' },
  'login.error': { en: 'Sign-in failed', zh: '登录失败' },
  ...CHAT_MESSAGES,
  ...SQL_PERF_MESSAGES,
  ...DATA_PANEL_MESSAGES,
  ...SETTINGS_MESSAGES,
}

/** 替换文案中的 {{var}} 占位符 */
export function formatMessage(
  template: string,
  vars: Record<string, string>
): string {
  let result = template
  for (const [key, value] of Object.entries(vars)) {
    result = result.split(`{{${key}}}`).join(value)
  }
  return result
}
