/**
 * SQL 性能分析页文案
 */
export type SqlPerfLocale = 'en' | 'zh'

export type SqlPerfMessageKey =
  | 'sqlPerf.tab.analysis'
  | 'sqlPerf.tab.log'
  | 'sqlPerf.selectInstance'
  | 'sqlPerf.selectDatabase'
  | 'sqlPerf.selectInstanceFirst'
  | 'sqlPerf.sqlPlaceholder'
  | 'sqlPerf.analyze'
  | 'sqlPerf.placeholder.progressWithLog'
  | 'sqlPerf.placeholder.analyzing'
  | 'sqlPerf.placeholder.idle'
  | 'sqlPerf.side.ratingTitle'
  | 'sqlPerf.side.scoreHint'
  | 'sqlPerf.side.issuesTitle'
  | 'sqlPerf.side.generating'
  | 'sqlPerf.side.noIssuesFromModel'
  | 'sqlPerf.side.none'
  | 'sqlPerf.log.loading'
  | 'sqlPerf.log.empty'
  | 'sqlPerf.log.col.instance'
  | 'sqlPerf.log.col.database'
  | 'sqlPerf.log.col.result'
  | 'sqlPerf.log.col.time'
  | 'sqlPerf.err.sqlRequired'
  | 'sqlPerf.err.instanceRequired'
  | 'sqlPerf.err.databaseRequired'
  | 'sqlPerf.loadDatasourceFailed'
  | 'sqlPerf.loadDatabasesFailed'
  | 'sqlPerf.loadLogFailed'
  | 'sqlPerf.gauge.empty'
  | 'sqlPerf.gauge.excellent'
  | 'sqlPerf.gauge.good'
  | 'sqlPerf.gauge.fair'
  | 'sqlPerf.gauge.belowAvg'
  | 'sqlPerf.gauge.poor'
  | 'sqlPerf.gauge.aria'

export const SQL_PERF_MESSAGES: Record<
  SqlPerfMessageKey,
  Record<SqlPerfLocale, string>
> = {
  'sqlPerf.tab.analysis': {
    en: 'AI SQL performance',
    zh: 'AI SQL性能分析',
  },
  'sqlPerf.tab.log': {
    en: 'AI SQL analysis log',
    zh: 'AISQL分析日志',
  },
  'sqlPerf.selectInstance': {
    en: 'Select instance',
    zh: '选择实例',
  },
  'sqlPerf.selectDatabase': {
    en: 'Select a database',
    zh: '请选择数据库',
  },
  'sqlPerf.selectInstanceFirst': {
    en: 'Select an instance first',
    zh: '先选实例',
  },
  'sqlPerf.sqlPlaceholder': {
    en:
      'Enter SQL, e.g.:\nSELECT * FROM users WHERE id = 1\nSELECT a.*, b.name FROM orders a LEFT JOIN users b ON a.user_id = b.id',
    zh:
      '请输入 SQL 语句，例如：\nSELECT * FROM users WHERE id = 1\nSELECT a.*, b.name FROM orders a LEFT JOIN users b ON a.user_id = b.id',
  },
  'sqlPerf.analyze': {
    en: 'Run AI analysis',
    zh: 'AI 性能分析',
  },
  'sqlPerf.placeholder.progressWithLog': {
    en: 'Analysis in progress…',
    zh: '分析进行中…',
  },
  'sqlPerf.placeholder.analyzing': {
    en: 'Analyzing, please wait…',
    zh: '正在分析中，请稍候…',
  },
  'sqlPerf.placeholder.idle': {
    en: 'Combined analysis and tuning suggestions will appear here.',
    zh: '左侧显示综合分析与优化建议',
  },
  'sqlPerf.side.ratingTitle': {
    en: 'SQL performance score',
    zh: 'SQL 性能评级',
  },
  'sqlPerf.side.scoreHint': {
    en:
      'Scale 0–10 (10 = best), based on execution plan, data volume, and indexes.',
    zh: '0～10 分，10 分为优秀（基于执行计划、体量与索引综合评估）',
  },
  'sqlPerf.side.issuesTitle': {
    en: 'Main issues',
    zh: '主要问题',
  },
  'sqlPerf.side.generating': {
    en: 'Generating…',
    zh: '生成中…',
  },
  'sqlPerf.side.noIssuesFromModel': {
    en: 'The model did not return separate issue items.',
    zh: '模型未单独列出问题条目',
  },
  'sqlPerf.side.none': {
    en: 'None',
    zh: '暂无',
  },
  'sqlPerf.log.loading': {
    en: 'Loading…',
    zh: '加载中…',
  },
  'sqlPerf.log.empty': {
    en: 'No SQL performance analysis records yet.',
    zh: '暂无 SQL 性能分析记录',
  },
  'sqlPerf.log.col.instance': { en: 'Instance', zh: '实例' },
  'sqlPerf.log.col.database': { en: 'Database', zh: '数据库' },
  'sqlPerf.log.col.result': { en: 'Result', zh: '分析结果' },
  'sqlPerf.log.col.time': { en: 'Time', zh: '时间' },
  'sqlPerf.err.sqlRequired': {
    en: 'Enter a SQL statement.',
    zh: '请输入 SQL 语句',
  },
  'sqlPerf.err.instanceRequired': {
    en: 'Select an instance.',
    zh: '请选择实例',
  },
  'sqlPerf.err.databaseRequired': {
    en: 'Select a database.',
    zh: '请选择数据库',
  },
  'sqlPerf.loadDatasourceFailed': {
    en: 'Failed to load instances',
    zh: '加载数据源失败',
  },
  'sqlPerf.loadDatabasesFailed': {
    en: 'Failed to load database list',
    zh: '加载数据库列表失败',
  },
  'sqlPerf.loadLogFailed': {
    en: 'Failed to load log',
    zh: '加载日志失败',
  },
  'sqlPerf.gauge.empty': {
    en: 'Score appears when analysis completes',
    zh: '分析完成后显示评分',
  },
  'sqlPerf.gauge.excellent': { en: 'Excellent', zh: '优秀' },
  'sqlPerf.gauge.good': { en: 'Good', zh: '良好' },
  'sqlPerf.gauge.fair': { en: 'Fair', zh: '一般' },
  'sqlPerf.gauge.belowAvg': { en: 'Below average', zh: '偏差' },
  'sqlPerf.gauge.poor': { en: 'Poor', zh: '较差' },
  'sqlPerf.gauge.aria': {
    en: 'SQL performance score {{score}} out of 10',
    zh: 'SQL 性能评分 {{score}} 分',
  },
}
