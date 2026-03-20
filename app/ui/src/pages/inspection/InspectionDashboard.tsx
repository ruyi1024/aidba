import { makeStyles, tokens } from '@fluentui/react-components'
import { ClipboardTaskListLtrRegular } from '@fluentui/react-icons'
import { useEffect, useState } from 'react'

/** 巡检状态：绿=正常，黄=预警，红=异常 */
export type InspectionStatus = 'ok' | 'warn' | 'error'

export interface InspectionItem {
  key: string
  label: string
}

export interface InstanceInspection {
  instanceId: string
  instanceName: string
  host: string
  port: number
  /** 各巡检项的状态 */
  items: Record<string, InspectionStatus>
}

// 巡检指标项（仅 MySQL 性能相关，不含系统指标）
const DEFAULT_ITEMS: InspectionItem[] = [
  { key: 'version', label: '版本' },
  { key: 'uptime', label: '运行时间' },
  { key: 'connections', label: '连接数' },
  { key: 'locks', label: '锁' },
  { key: 'transactions', label: '事务' },
  { key: 'qps', label: 'QPS' },
  { key: 'tps', label: 'TPS' },
  { key: 'slow_queries', label: '慢查询' },
  { key: 'threads_running', label: '运行线程' },
  { key: 'buffer_pool_hit', label: 'Buffer Pool 命中率' },
  { key: 'innodb_row_lock', label: 'InnoDB 行锁' },
  { key: 'open_tables', label: '打开表数' },
]

// 示例数据（后续接入真实 API）
const MOCK_INSPECTIONS: InstanceInspection[] = [
  {
    instanceId: '1',
    instanceName: '主库',
    host: '127.0.0.1',
    port: 3306,
    items: {
      version: 'ok',
      uptime: 'ok',
      connections: 'ok',
      locks: 'ok',
      transactions: 'ok',
      qps: 'ok',
      tps: 'ok',
      slow_queries: 'warn',
      threads_running: 'ok',
      buffer_pool_hit: 'ok',
      innodb_row_lock: 'ok',
      open_tables: 'ok',
    },
  },
  {
    instanceId: '2',
    instanceName: '从库-1',
    host: '127.0.0.1',
    port: 3307,
    items: {
      version: 'ok',
      uptime: 'ok',
      connections: 'warn',
      locks: 'ok',
      transactions: 'ok',
      qps: 'ok',
      tps: 'ok',
      slow_queries: 'ok',
      threads_running: 'warn',
      buffer_pool_hit: 'error',
      innodb_row_lock: 'ok',
      open_tables: 'ok',
    },
  },
]

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    gap: '16px',
    padding: '20px',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '12px',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  titleIcon: {
    color: tokens.colorBrandForeground1,
    fontSize: '24px',
  },
  title: {
    fontSize: '18px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
  },
  subtitle: {
    fontSize: '13px',
    color: tokens.colorNeutralForeground3,
  },
  tableWrapper: {
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  th: {
    padding: '12px 16px',
    textAlign: 'left',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground3,
    borderBottom: `2px solid ${tokens.colorNeutralStroke2}`,
    position: 'sticky',
    top: 0,
    zIndex: 2,
  },
  thInstance: {
    minWidth: '180px',
    position: 'sticky',
    left: 0,
    zIndex: 3,
    backgroundColor: tokens.colorNeutralBackground3,
    boxShadow: '2px 0 4px rgba(0,0,0,0.06)',
  },
  thStatus: {
    textAlign: 'center',
    minWidth: '80px',
  },
  td: {
    padding: '12px 16px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    color: tokens.colorNeutralForeground1,
  },
  tdInstance: {
    fontWeight: 500,
    position: 'sticky',
    left: 0,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: '2px 0 4px rgba(0,0,0,0.04)',
  },
  instanceName: {
    fontWeight: 600,
    color: tokens.colorBrandForeground1,
  },
  instanceAddr: {
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
    marginTop: '2px',
  },
  statusCell: {
    textAlign: 'center',
    minWidth: '80px',
  },
  statusDot: {
    display: 'inline-flex',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
  },
  statusOk: {
    backgroundColor: tokens.colorPaletteGreenBackground3,
    boxShadow: `0 0 8px ${tokens.colorPaletteGreenBackground3}`,
  },
  statusWarn: {
    backgroundColor: tokens.colorPaletteYellowBackground3,
    boxShadow: `0 0 8px ${tokens.colorPaletteYellowBackground3}`,
  },
  statusError: {
    backgroundColor: tokens.colorPaletteRedBackground3,
    boxShadow: `0 0 8px ${tokens.colorPaletteRedBackground3}`,
  },
  legend: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
  },
  empty: {
    padding: '48px 24px',
    textAlign: 'center',
    color: tokens.colorNeutralForeground3,
    fontSize: '14px',
  },
})

function StatusDot({ status }: { status: InspectionStatus }) {
  const classes = useStyles()
  const dotClass =
    status === 'ok'
      ? classes.statusOk
      : status === 'warn'
        ? classes.statusWarn
        : classes.statusError
  const title = status === 'ok' ? '正常' : status === 'warn' ? '预警' : '异常'
  return (
    <span
      className={`${classes.statusDot} ${dotClass}`}
      title={title}
      aria-label={title}
    />
  )
}

export default function InspectionDashboard() {
  const styles = useStyles()
  const [inspections, setInspections] = useState<InstanceInspection[]>([])

  useEffect(() => {
    // 暂时使用 mock 数据，后续接入真实巡检 API
    setInspections(MOCK_INSPECTIONS)
  }, [])

  const items = DEFAULT_ITEMS

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <ClipboardTaskListLtrRegular className={styles.titleIcon} />
          <div>
            <h1 className={styles.title}>AI 巡检台</h1>
            <p className={styles.subtitle}>
              实例健康巡检 · 绿=正常 黄=预警 红=异常
            </p>
          </div>
        </div>
        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span
              className={styles.legendDot}
              style={{ backgroundColor: tokens.colorPaletteGreenBackground3 }}
            />
            正常
          </span>
          <span className={styles.legendItem}>
            <span
              className={styles.legendDot}
              style={{ backgroundColor: tokens.colorPaletteYellowBackground3 }}
            />
            预警
          </span>
          <span className={styles.legendItem}>
            <span
              className={styles.legendDot}
              style={{ backgroundColor: tokens.colorPaletteRedBackground3 }}
            />
            异常
          </span>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        {inspections.length === 0 ? (
          <div className={styles.empty}>
            暂无巡检数据，请先添加数据源并执行巡检
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={`${styles.th} ${styles.thInstance}`}>
                  实例信息
                </th>
                {items.map((item) => (
                  <th key={item.key} className={`${styles.th} ${styles.thStatus}`}>
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inspections.map((inst) => (
                <tr key={inst.instanceId}>
                  <td className={`${styles.td} ${styles.tdInstance}`}>
                    <div className={styles.instanceName}>{inst.instanceName}</div>
                    <div className={styles.instanceAddr}>
                      {inst.host}:{inst.port}
                    </div>
                  </td>
                  {items.map((item) => (
                    <td
                      key={item.key}
                      className={`${styles.td} ${styles.statusCell}`}
                    >
                      <StatusDot
                        status={
                          inst.items[item.key] ?? 'ok'
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
