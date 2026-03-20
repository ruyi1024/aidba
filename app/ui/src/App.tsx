import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { LocaleProvider } from './contexts/LocaleContext'
import { AppShell } from './components/AppShell'
import { Login } from './pages/login/Login'
import Files from "./pages/files/Files"
import Review from "./pages/review/Review"
import InspectionDashboard from "./pages/inspection/InspectionDashboard"
import Settings from "./pages/settings/Settings"
import SqlPerformanceAnalysis from "./pages/sqlPerformance/SqlPerformanceAnalysis"
import Workbench from "./pages/workbench/Workbench"
import AiQueryData from "./pages/aiQueryData/AiQueryData"
import type { ThemeMode } from './theme'

type AppProps = {
  mode: ThemeMode
  onToggleMode: () => void
}

function App({ mode, onToggleMode }: AppProps) {
  return (
    <LocaleProvider>
      <AuthProvider>
        <AppContent mode={mode} onToggleMode={onToggleMode} />
      </AuthProvider>
    </LocaleProvider>
  )
}

function AppContent({ mode, onToggleMode }: AppProps) {
  const { isLoggedIn } = useAuth()

  if (!isLoggedIn) {
    return <Login />
  }

  return (
    <AppShell mode={mode} onToggleMode={onToggleMode}>
      <Pages />
    </AppShell>
  )
}

function SettingsRoute() {
  const { isAdmin } = useAuth()
  if (!isAdmin) {
    return <Navigate to="/" replace />
  }
  return <Settings />
}

function Pages() {
  return (
    <Routes>
      <Route path="/" element={<Workbench />} />
      <Route path="/workbench" element={<Workbench />} />
      <Route path="/ai-query-data" element={<AiQueryData />} />
      <Route path="/sql-performance" element={<SqlPerformanceAnalysis />} />
      <Route path="/inspection" element={<InspectionDashboard />} />
      <Route path="/settings" element={<SettingsRoute />} />
      <Route path="/files" element={<Files />} />
      <Route path="/review" element={<Review />} />
    </Routes>
  )
}

export default App;
