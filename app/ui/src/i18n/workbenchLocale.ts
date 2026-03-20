/**
 * 工作台右侧「数据与状态」面板（含图表）文案
 */
export type WorkbenchLocale = 'en' | 'zh'

export type DataPanelMessageKey =
  | 'dataPanel.title'
  | 'dataPanel.collapse'
  | 'dataPanel.status.idle'
  | 'dataPanel.status.running'
  | 'dataPanel.status.success'
  | 'dataPanel.status.error'
  | 'dataPanel.loading'
  | 'dataPanel.empty.line1'
  | 'dataPanel.empty.line2'
  | 'dataPanel.tab.data'
  | 'dataPanel.tab.chart'
  | 'dataPanel.tab.log'
  | 'dataPanel.tab.error'
  | 'dataPanel.noTableData'
  | 'dataPanel.resultSet'
  | 'dataPanel.section.connection'
  | 'dataPanel.section.connectionIndexed'
  | 'dataPanel.section.metrics'
  | 'dataPanel.log.empty'
  | 'dataPanel.error.title'
  | 'dataPanel.pagination.range'
  | 'dataPanel.pagination.perPage'
  | 'dataPanel.pagination.prev'
  | 'dataPanel.pagination.next'
  | 'dataPanel.chart.tooltipValue'
  | 'dataPanel.chart.conn.maxConnections'
  | 'dataPanel.chart.conn.totalConnections'
  | 'dataPanel.chart.conn.activeSessions'
  | 'dataPanel.chart.conn.waitingSessions'
  | 'dataPanel.chart.conn.availableSlots'
  | 'dataPanel.chart.conn.subtitle'
  | 'dataPanel.chart.conn.usageLine'
  | 'dataPanel.chart.metrics.subtitle'
  | 'dataPanel.chart.metrics.empty'

export const DATA_PANEL_MESSAGES: Record<
  DataPanelMessageKey,
  Record<WorkbenchLocale, string>
> = {
  'dataPanel.title': { en: 'Data & status', zh: '数据与状态' },
  'dataPanel.collapse': { en: 'Collapse panel', zh: '收起' },
  'dataPanel.status.idle': { en: 'Ready', zh: '就绪' },
  'dataPanel.status.running': { en: 'Running', zh: '执行中' },
  'dataPanel.status.success': { en: 'Success', zh: '成功' },
  'dataPanel.status.error': { en: 'Error', zh: '错误' },
  'dataPanel.loading': { en: 'Loading…', zh: '加载中' },
  'dataPanel.empty.line1': {
    en: 'See data and execution status from the AI chat here.',
    zh: '在此查看 AI 对话产生的数据与执行状态',
  },
  'dataPanel.empty.line2': {
    en: 'Run SQL, analysis, or other commands — results appear here.',
    zh: '输入 SQL 查询、系统分析等指令，结果将在此展示',
  },
  'dataPanel.tab.data': { en: 'Data', zh: '数据' },
  'dataPanel.tab.chart': { en: 'Charts', zh: '图表' },
  'dataPanel.tab.log': { en: 'Log', zh: '日志' },
  'dataPanel.tab.error': { en: 'Errors', zh: '错误' },
  'dataPanel.noTableData': { en: 'No table data', zh: '暂无表格数据' },
  'dataPanel.resultSet': { en: 'Result set #{{n}}', zh: '结果集 #{{n}}' },
  'dataPanel.section.connection': {
    en: 'Connection & session analysis',
    zh: '连接与会话分析',
  },
  'dataPanel.section.connectionIndexed': {
    en: 'Connection & session analysis #{{n}}',
    zh: '连接与会话分析 #{{n}}',
  },
  'dataPanel.section.metrics': {
    en: 'Metrics trend #{{n}}',
    zh: '监控指标趋势 #{{n}}',
  },
  'dataPanel.log.empty': { en: 'No log entries', zh: '暂无日志' },
  'dataPanel.error.title': { en: 'Error', zh: '错误' },
  'dataPanel.pagination.range': {
    en: 'Rows {{start}}–{{end}} of {{total}}',
    zh: '第 {{start}}-{{end}} 条，共 {{total}} 条',
  },
  'dataPanel.pagination.perPage': { en: 'Per page', zh: '每页' },
  'dataPanel.pagination.prev': { en: 'Previous', zh: '上一页' },
  'dataPanel.pagination.next': { en: 'Next', zh: '下一页' },
  'dataPanel.chart.tooltipValue': { en: 'Value', zh: '数值' },
  'dataPanel.chart.conn.maxConnections': {
    en: 'Max connections',
    zh: '最大连接数',
  },
  'dataPanel.chart.conn.totalConnections': {
    en: 'Total connections',
    zh: '当前总连接',
  },
  'dataPanel.chart.conn.activeSessions': {
    en: 'Active sessions',
    zh: '活动会话',
  },
  'dataPanel.chart.conn.waitingSessions': {
    en: 'Waiting sessions',
    zh: '等待会话',
  },
  'dataPanel.chart.conn.availableSlots': {
    en: 'Available slots',
    zh: '可用槽位',
  },
  'dataPanel.chart.conn.subtitle': {
    en: 'Instance {{host}}:{{port}} · core connection & session metrics',
    zh: '实例 {{host}}:{{port}} · 连接与会话核心指标',
  },
  'dataPanel.chart.conn.usageLine': {
    en: 'Slots used: {{used}}% · Available: {{avail}}%',
    zh: '连接槽位已用：{{used}}% · 可用占比：{{avail}}%',
  },
  'dataPanel.chart.metrics.subtitle': {
    en: 'Instance {{host}}:{{port}} · last ~10 minutes',
    zh: '实例 {{host}}:{{port}} · 近 10 分钟',
  },
  'dataPanel.chart.metrics.empty': {
    en: 'No metrics data',
    zh: '暂无指标数据',
  },
}
