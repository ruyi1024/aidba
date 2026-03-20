import { Button, makeStyles, tokens } from '@fluentui/react-components'
import { PanelRightExpandRegular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatPanel } from '../../components/ChatPanel'
import { useLocale } from '../../contexts/LocaleContext'
import { DataStatusPanel } from '../../components/DataStatusPanel'
import type { ExecutionResult, WorkbenchStatus } from '../../types/workbench'

const MIN_LEFT = 320
const MIN_RIGHT = 280
const DEFAULT_LEFT = 420

const useStyles = makeStyles({
  layout: {
    display: 'flex',
    height: 'calc(100vh - 120px)',
    minHeight: 'calc(100vh - 120px)',
    overflow: 'hidden',
  },
  left: {
    minWidth: 0,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '12px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
    position: 'relative',
  },
  resizer: {
    width: '6px',
    flexShrink: 0,
    cursor: 'col-resize',
    backgroundColor: tokens.colorNeutralStroke2,
    transition: 'background-color 150ms',
    '&:hover': {
      backgroundColor: tokens.colorBrandStroke1,
    },
  },
  right: {
    minWidth: 0,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '12px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
  },
  expandTab: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 10,
    minWidth: 'auto',
    padding: '8px 6px',
    borderRadius: '8px 0 0 8px',
    borderRight: 'none',
    boxShadow: `-2px 0 8px ${tokens.colorNeutralShadowAmbient}`,
  },
})

export default function Workbench() {
  const classes = useStyles()
  const { t } = useLocale()
  const [status, setStatus] = useState<WorkbenchStatus>('idle')
  const [results, setResults] = useState<ExecutionResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [leftWidth, setLeftWidth] = useState(DEFAULT_LEFT)
  const [isDragging, setIsDragging] = useState(false)
  const layoutRef = useRef<HTMLDivElement>(null)

  const handleDataUpdate = useCallback((data: ExecutionResult[]) => {
    setResults(data)
    const hasError = data.some((r) => r.type === 'error')
    const hasTable = data.some((r) => r.type === 'table')
    setStatus((s) =>
      hasError ? 'error' : hasTable || data.length > 0 ? 'success' : s === 'running' ? 'running' : 'idle'
    )
  }, [])

  const handleStatusChange = useCallback((sending: boolean) => {
    setIsLoading(sending)
    setStatus((s) => {
      if (sending) return 'running'
      if (s === 'running') return 'idle'
      return s
    })
  }, [])

  const hasTableData = results.some((r) => r.type === 'table')
  const hasChartData = results.some((r) => r.type === 'chart')
  const showRightForData = hasTableData || hasChartData
  const [isRightCollapsed, setIsRightCollapsed] = useState(false)
  const showRightPanel = showRightForData && !isRightCollapsed

  useEffect(() => {
    if (!isDragging) return
    const onMove = (e: MouseEvent) => {
      const el = layoutRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const totalWidth = rect.width
      let w = e.clientX - rect.left
      w = Math.max(MIN_LEFT, Math.min(totalWidth - MIN_RIGHT - 6, w))
      setLeftWidth(w)
    }
    const onUp = () => setIsDragging(false)
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging])

  return (
    <div ref={layoutRef} className={classes.layout}>
      <div
        className={classes.left}
        style={{
          flex: showRightPanel ? `0 0 ${leftWidth}px` : '1 1 0',
          minWidth: showRightPanel ? MIN_LEFT : 0,
        }}
      >
        <ChatPanel
          onDataUpdate={handleDataUpdate}
          onStatusChange={handleStatusChange}
        />
        {showRightForData && isRightCollapsed && (
          <Button
            className={classes.expandTab}
            appearance="secondary"
            icon={<PanelRightExpandRegular />}
            title="展开数据"
            onClick={() => setIsRightCollapsed(false)}
          />
        )}
      </div>
      {showRightPanel && (
        <>
          <div
            className={classes.resizer}
            role="separator"
            aria-label={t('workbench.resizeSplit')}
            onMouseDown={() => setIsDragging(true)}
          />
          <div className={classes.right} style={{ flex: '1 1 0', minWidth: MIN_RIGHT }}>
            <DataStatusPanel
              status={status}
              results={results}
              isLoading={isLoading}
              onCollapse={() => setIsRightCollapsed(true)}
            />
          </div>
        </>
      )}
    </div>
  )
}
