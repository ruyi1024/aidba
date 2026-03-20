/**
 * AI 聊天面板文案，与 messages.ts 中的 AppLocale 一致
 */
export type ChatLocale = 'en' | 'zh'

export type ChatMessageKey =
  | 'chat.title'
  | 'chat.empty.line1'
  | 'chat.empty.line2'
  | 'chat.querying'
  | 'chat.queryDone'
  | 'chat.type'
  | 'chat.selectType'
  | 'chat.datasource'
  | 'chat.selectDatasource'
  | 'chat.database'
  | 'chat.selectDatabase'
  | 'chat.selectDatasourceFirst'
  | 'chat.inputPlaceholder'
  | 'chat.send'
  | 'chat.errNeedDatasource'
  | 'chat.errNeedDatabase'
  | 'chat.loadDatasourceFailed'
  | 'chat.loadDatabasesFailed'
  | 'chat.streamFailedFallback'
  | 'chat.errorPrefix'
  | 'chat.quick.dbOverview'
  | 'chat.quick.connectionSession'
  | 'chat.quick.metrics'
  | 'chat.quick.sqlOptimize'
  | 'chat.quick.capacity'
  | 'chat.quick.tableStructure'
  | 'chat.quick.showCreateTable'
  | 'chat.quick.queryData'

export const CHAT_MESSAGES: Record<ChatMessageKey, Record<ChatLocale, string>> = {
  'chat.title': { en: 'AI chat', zh: 'AI 对话' },
  'chat.empty.line1': {
    en: 'Enter a question or instruction, for example:',
    zh: '输入您的问题或指令，例如：',
  },
  'chat.empty.line2': {
    en: '“Database status”, “Run SQL”, “Performance analysis”, “Table structure”',
    zh: '「查询数据库状态」「执行 SQL」「分析性能」「表结构检查」',
  },
  'chat.querying': { en: 'Querying…', zh: '正在查询…' },
  'chat.queryDone': {
    en: 'Done. Results are shown on the right.',
    zh: '查询完成，结果已显示在右侧',
  },
  'chat.type': { en: 'Type', zh: '类型' },
  'chat.selectType': { en: 'Select type', zh: '选择类型' },
  'chat.datasource': { en: 'Data source', zh: '数据源' },
  'chat.selectDatasource': { en: 'Select a data source', zh: '请选择数据源' },
  'chat.database': { en: 'Database', zh: '数据库' },
  'chat.selectDatabase': { en: 'Select a database', zh: '请选择数据库' },
  'chat.selectDatasourceFirst': {
    en: 'Select a data source first',
    zh: '先选数据源',
  },
  'chat.inputPlaceholder': { en: 'Type a message…', zh: '输入消息…' },
  'chat.send': { en: 'Send', zh: '发送' },
  'chat.errNeedDatasource': {
    en: 'Select a data source before running SQL or database actions.',
    zh: '执行 SQL 或数据库相关功能前请先选择数据源',
  },
  'chat.errNeedDatabase': {
    en: 'Select a database before running SQL or database actions.',
    zh: '执行 SQL 或数据库相关功能前请先选择数据库',
  },
  'chat.loadDatasourceFailed': {
    en: 'Failed to load data sources',
    zh: '加载数据源失败',
  },
  'chat.loadDatabasesFailed': {
    en: 'Failed to load database list',
    zh: '加载数据库列表失败',
  },
  'chat.streamFailedFallback': {
    en: 'Request failed: {{message}}. Trying non-streaming…',
    zh: '请求失败：{{message}}。正在尝试非流式请求…',
  },
  'chat.errorPrefix': { en: 'Error:', zh: '错误：' },
  'chat.quick.dbOverview': { en: 'Database overview', zh: '数据库概览' },
  'chat.quick.connectionSession': {
    en: 'Connection session analysis',
    zh: '连接会话分析',
  },
  'chat.quick.metrics': { en: 'Metrics analysis', zh: '监控指标分析' },
  'chat.quick.sqlOptimize': { en: 'SQL optimization', zh: 'SQL语句优化' },
  'chat.quick.capacity': { en: 'Capacity management', zh: '容量管理' },
  'chat.quick.tableStructure': {
    en: 'Describe table structure',
    zh: '查询表结构',
  },
  'chat.quick.showCreateTable': {
    en: 'Show CREATE TABLE',
    zh: '查询建表语句',
  },
  'chat.quick.queryData': { en: 'Query data', zh: '查询数据' },
}
