import { FluentProvider } from '@fluentui/react-components'
import ReactDOM from 'react-dom/client'
import { BrowserRouter as Router } from 'react-router-dom'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'
import { getAppTheme, ThemeMode } from './theme'
import { useEffect, useState } from 'react'

const THEME_STORAGE_KEY = 'themeMode'
/** 首次访问或未保存偏好时的默认主题 */
const DEFAULT_THEME_MODE: ThemeMode = 'dark'

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

function Root() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null
      if (saved === 'light' || saved === 'dark') return saved
    } catch {
      /* ignore */
    }
    return DEFAULT_THEME_MODE
  })

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch {
      /* ignore */
    }
    document.body.dataset.theme = mode
    document.documentElement.style.colorScheme = mode === 'dark' ? 'dark' : 'light'
  }, [mode])

  return (
    <ErrorBoundary>
      <Router>
        <FluentProvider theme={getAppTheme(mode)}>
          <App mode={mode} onToggleMode={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))} />
        </FluentProvider>
      </Router>
    </ErrorBoundary>
  )
}

root.render(<Root />)
