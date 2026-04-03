/**
 * 配置页（Settings）文案，与 messages.ts 中的 AppLocale 一致
 */
export type SettingsLocale = 'en' | 'zh'

export type SettingsMessageKey =
  | 'settings.placeholder'
  | 'settings.nav.user'
  | 'settings.nav.email'
  | 'settings.nav.model'
  | 'settings.nav.datasource'
  | 'settings.nav.task'
  | 'settings.common.save'
  | 'settings.common.saving'
  | 'settings.common.cancel'
  | 'settings.common.delete'
  | 'settings.common.edit'
  | 'settings.common.yes'
  | 'settings.common.no'
  | 'settings.common.optional'
  | 'settings.common.default'
  | 'settings.common.disabled'
  | 'settings.common.enabled'
  | 'settings.common.enable'
  | 'settings.common.add'
  | 'settings.common.selectType'
  | 'settings.common.loadFailed'
  | 'settings.common.saveFailed'
  | 'settings.common.deleteFailed'
  | 'settings.common.saveSuccess'
  | 'settings.common.deleteSuccess'
  | 'settings.common.executeFailed'
  | 'settings.common.passwordNew'
  | 'settings.common.passwordKeep'
  | 'settings.user.title'
  | 'settings.user.desc'
  | 'settings.user.add'
  | 'settings.user.empty'
  | 'settings.user.colUsername'
  | 'settings.user.colChineseName'
  | 'settings.user.colAdmin'
  | 'settings.user.colRemark'
  | 'settings.user.colLastLogin'
  | 'settings.user.colActions'
  | 'settings.user.dialogNew'
  | 'settings.user.dialogEdit'
  | 'settings.user.usernamePh'
  | 'settings.user.chineseNamePh'
  | 'settings.user.admin'
  | 'settings.user.remarkPh'
  | 'settings.user.errUsername'
  | 'settings.user.errPassword'
  | 'settings.user.loadFailed'
  | 'settings.user.confirmDelete'
  | 'settings.email.title'
  | 'settings.email.desc'
  | 'settings.email.smtpHost'
  | 'settings.email.smtpPort'
  | 'settings.email.from'
  | 'settings.email.password'
  | 'settings.email.loadFailed'
  | 'settings.email.verifying'
  | 'settings.model.presetAli'
  | 'settings.model.formNew'
  | 'settings.model.formEdit'
  | 'settings.model.descHint'
  | 'settings.model.listTitle'
  | 'settings.model.add'
  | 'settings.model.placeholderSelect'
  | 'settings.model.name'
  | 'settings.model.namePh'
  | 'settings.model.apiBase'
  | 'settings.model.apiBasePh'
  | 'settings.model.apiKey'
  | 'settings.model.apiKeyPh'
  | 'settings.model.modelName'
  | 'settings.model.modelNamePhGeneric'
  | 'settings.model.modelNamePhQwen'
  | 'settings.model.modelNamePhOpenAI'
  | 'settings.model.scenarioDefaults'
  | 'settings.model.scenarioDefaultsDesc'
  | 'settings.model.defaultWorkbench'
  | 'settings.model.defaultSqlPerf'
  | 'settings.model.selectScenarioModel'
  | 'settings.model.saveScenarioDefaults'
  | 'settings.model.savingScenarioDefaults'
  | 'settings.model.loadFailed'
  | 'settings.model.verifying'
  | 'settings.model.confirmDelete'
  | 'settings.datasource.titleNew'
  | 'settings.datasource.titleEdit'
  | 'settings.datasource.desc'
  | 'settings.datasource.listTitle'
  | 'settings.datasource.add'
  | 'settings.datasource.namePh'
  | 'settings.datasource.typeLabel'
  | 'settings.datasource.typePh'
  | 'settings.datasource.host'
  | 'settings.datasource.hostPh'
  | 'settings.datasource.port'
  | 'settings.datasource.username'
  | 'settings.datasource.usernamePh'
  | 'settings.datasource.password'
  | 'settings.datasource.errRequired'
  | 'settings.datasource.errPasswordNew'
  | 'settings.datasource.verifying'
  | 'settings.datasource.loadFailed'
  | 'settings.datasource.confirmDelete'
  | 'settings.datasource.emptyState'
  | 'settings.task.scheduleCron'
  | 'settings.task.scheduleInterval'
  | 'settings.task.formNew'
  | 'settings.task.formEdit'
  | 'settings.task.desc'
  | 'settings.task.listTitle'
  | 'settings.task.add'
  | 'settings.task.placeholderSelect'
  | 'settings.task.name'
  | 'settings.task.namePh'
  | 'settings.task.scheduleType'
  | 'settings.task.cronLabel'
  | 'settings.task.cronPh'
  | 'settings.task.intervalLabel'
  | 'settings.task.scriptLabel'
  | 'settings.task.scriptPh'
  | 'settings.task.scriptPick'
  | 'settings.task.scriptDirHint'
  | 'settings.task.enableTask'
  | 'settings.task.runNow'
  | 'settings.task.running'
  | 'settings.task.errName'
  | 'settings.task.errCron'
  | 'settings.task.errInterval'
  | 'settings.task.configureScriptFirst'
  | 'settings.task.triggered'
  | 'settings.task.loadFailed'
  | 'settings.task.confirmDelete'
  | 'settings.task.logsTitle'
  | 'settings.task.logsButton'
  | 'settings.task.logsClose'
  | 'settings.task.logsLoadFailed'
  | 'settings.task.logsEmpty'
  | 'settings.task.logColStart'
  | 'settings.task.logColEnd'
  | 'settings.task.logColStatus'
  | 'settings.task.logColDuration'
  | 'settings.task.logColDetail'
  | 'settings.task.logStatusRunning'
  | 'settings.task.logStatusSuccess'
  | 'settings.task.logStatusFailed'
  | 'settings.task.logStatusTimeout'

export const SETTINGS_MESSAGES: Record<SettingsMessageKey, Record<SettingsLocale, string>> = {
  'settings.placeholder': {
    en: 'Select a configuration section',
    zh: '请选择配置项',
  },
  'settings.nav.user': { en: 'Users', zh: '用户' },
  'settings.nav.email': { en: 'Email', zh: '邮箱' },
  'settings.nav.model': { en: 'Models', zh: '模型' },
  'settings.nav.datasource': { en: 'Data sources', zh: '数据源' },
  'settings.nav.task': { en: 'Scheduled tasks', zh: '定时任务' },
  'settings.common.save': { en: 'Save', zh: '保存' },
  'settings.common.saving': { en: 'Saving…', zh: '保存中…' },
  'settings.common.cancel': { en: 'Cancel', zh: '取消' },
  'settings.common.delete': { en: 'Delete', zh: '删除' },
  'settings.common.edit': { en: 'Edit', zh: '编辑' },
  'settings.common.yes': { en: 'Yes', zh: '是' },
  'settings.common.no': { en: 'No', zh: '否' },
  'settings.common.optional': { en: 'Optional', zh: '可选' },
  'settings.common.default': { en: 'Default', zh: '默认' },
  'settings.common.disabled': { en: 'Disabled', zh: '已禁用' },
  'settings.common.enabled': { en: 'Enabled', zh: '启用' },
  'settings.common.enable': { en: 'Enabled', zh: '启用' },
  'settings.common.add': { en: 'Add', zh: '新增' },
  'settings.common.selectType': { en: 'Select type', zh: '选择类型' },
  'settings.common.loadFailed': { en: 'Failed to load', zh: '加载失败' },
  'settings.common.saveFailed': { en: 'Save failed', zh: '保存失败' },
  'settings.common.deleteFailed': { en: 'Delete failed', zh: '删除失败' },
  'settings.common.saveSuccess': { en: 'Saved', zh: '保存成功' },
  'settings.common.deleteSuccess': { en: 'Deleted', zh: '删除成功' },
  'settings.common.executeFailed': { en: 'Execution failed', zh: '执行失败' },
  'settings.common.passwordNew': { en: 'Enter password', zh: '请输入密码' },
  'settings.common.passwordKeep': {
    en: 'Leave blank to keep unchanged',
    zh: '留空则不修改',
  },
  'settings.user.title': { en: 'User management', zh: '用户管理' },
  'settings.user.desc': {
    en: 'Create, edit, and delete user accounts',
    zh: '管理用户账号，支持新增、编辑、删除',
  },
  'settings.user.add': { en: 'Add user', zh: '新增用户' },
  'settings.user.empty': {
    en: 'No users yet. Click “Add user”.',
    zh: '暂无用户，点击「新增用户」添加',
  },
  'settings.user.colUsername': { en: 'Username', zh: '用户名' },
  'settings.user.colChineseName': { en: 'Display name', zh: '中文名' },
  'settings.user.colAdmin': { en: 'Admin', zh: '管理员' },
  'settings.user.colRemark': { en: 'Remark', zh: '备注' },
  'settings.user.colLastLogin': { en: 'Last login', zh: '最后登录' },
  'settings.user.colActions': { en: 'Actions', zh: '操作' },
  'settings.user.dialogNew': { en: 'Add user', zh: '新增用户' },
  'settings.user.dialogEdit': { en: 'Edit user', zh: '编辑用户' },
  'settings.user.usernamePh': { en: 'Login username', zh: '登录用户名' },
  'settings.user.chineseNamePh': { en: 'e.g. Zhang San', zh: '如：张三' },
  'settings.user.admin': { en: 'Administrator', zh: '管理员' },
  'settings.user.remarkPh': { en: 'Optional', zh: '可选' },
  'settings.user.errUsername': { en: 'Username is required', zh: '用户名不能为空' },
  'settings.user.errPassword': { en: 'Password is required', zh: '密码不能为空' },
  'settings.user.loadFailed': { en: 'Failed to load users', zh: '加载用户列表失败' },
  'settings.user.confirmDelete': {
    en: 'Delete user “{{name}}”?',
    zh: '确定删除用户「{{name}}」？',
  },
  'settings.email.title': { en: 'Email (SMTP)', zh: '邮箱配置' },
  'settings.email.desc': {
    en: 'SMTP settings for alerts and notifications',
    zh: '配置告警、通知等邮件发送相关参数',
  },
  'settings.email.smtpHost': { en: 'SMTP server', zh: 'SMTP 服务器' },
  'settings.email.smtpPort': { en: 'SMTP port', zh: 'SMTP 端口' },
  'settings.email.from': { en: 'From address', zh: '发件邮箱' },
  'settings.email.password': { en: 'Password / app password', zh: '邮箱密码/授权码' },
  'settings.email.loadFailed': {
    en: 'Failed to load email settings',
    zh: '加载邮箱配置失败',
  },
  'settings.email.verifying': {
    en: 'Verifying SMTP connection…',
    zh: '正在检测 SMTP 连接…',
  },
  'settings.model.presetAli': { en: 'Alibaba Bailian', zh: '阿里百炼' },
  'settings.model.formNew': { en: 'Add model', zh: '新增模型' },
  'settings.model.formEdit': { en: 'Edit model', zh: '编辑模型' },
  'settings.model.descHint': {
    en: 'API URL, key, and model id',
    zh: '配置 API 地址、密钥及模型标识',
  },
  'settings.model.listTitle': { en: 'Models', zh: '模型列表' },
  'settings.model.add': { en: 'Add model', zh: '新增模型' },
  'settings.model.placeholderSelect': {
    en: 'Select a model on the left or click “Add model”.',
    zh: '请从左侧选择模型进行编辑，或点击「新增模型」添加',
  },
  'settings.model.name': { en: 'Name', zh: '名称' },
  'settings.model.namePh': { en: 'e.g. DeepSeek, OpenAI', zh: '如：DeepSeek、OpenAI' },
  'settings.model.apiBase': { en: 'API base URL', zh: 'API 地址' },
  'settings.model.apiBasePh': { en: 'https://api.example.com/v1', zh: 'https://api.example.com/v1' },
  'settings.model.apiKey': { en: 'API key', zh: 'API Key' },
  'settings.model.apiKeyPh': { en: 'sk-...', zh: 'sk-...' },
  'settings.model.modelName': { en: 'Model id', zh: '模型标识' },
  'settings.model.modelNamePhGeneric': {
    en: 'e.g. llama3.2, qwen2.5, deepseek',
    zh: 'llama3.2 / qwen2.5 / deepseek 等',
  },
  'settings.model.modelNamePhQwen': {
    en: 'e.g. qwen-turbo, qwen-plus, qwen-max',
    zh: 'qwen-turbo / qwen-plus / qwen-max 等',
  },
  'settings.model.modelNamePhOpenAI': {
    en: 'e.g. gpt-4, deepseek-chat',
    zh: 'gpt-4 / deepseek-chat 等',
  },
  'settings.model.scenarioDefaults': {
    en: 'Default models by feature',
    zh: '场景默认模型',
  },
  'settings.model.scenarioDefaultsDesc': {
    en: 'Each feature must use a model from the list below. Keys and URLs are configured per model record.',
    zh: '两个功能必须各选一个已配置的模型；API 地址与密钥在下方模型列表中维护。',
  },
  'settings.model.defaultWorkbench': {
    en: 'AI workbench',
    zh: 'AI 工作台',
  },
  'settings.model.defaultSqlPerf': {
    en: 'AI SQL performance',
    zh: 'AI SQL 性能分析',
  },
  'settings.model.selectScenarioModel': {
    en: 'Select a model',
    zh: '请选择模型',
  },
  'settings.model.saveScenarioDefaults': {
    en: 'Save scenario defaults',
    zh: '保存场景默认',
  },
  'settings.model.savingScenarioDefaults': {
    en: 'Saving…',
    zh: '保存中…',
  },
  'settings.model.loadFailed': { en: 'Failed to load models', zh: '加载模型列表失败' },
  'settings.model.verifying': {
    en: 'Validating model API…',
    zh: '正在校验模型接口…',
  },
  'settings.model.confirmDelete': {
    en: 'Delete model “{{name}}”?',
    zh: '确定删除模型「{{name}}」？',
  },
  'settings.datasource.titleNew': { en: 'Add data source', zh: '新增数据源' },
  'settings.datasource.titleEdit': { en: 'Edit data source', zh: '编辑数据源' },
  'settings.datasource.desc': {
    en: 'Connection details; pick a type from the list',
    zh: '配置数据库连接信息，数据源类型从预设列表选择',
  },
  'settings.datasource.listTitle': { en: 'Data sources', zh: '数据源列表' },
  'settings.datasource.add': { en: 'Add data source', zh: '新增数据源' },
  'settings.datasource.namePh': {
    en: 'e.g. Production, Test',
    zh: '如：生产库、测试库',
  },
  'settings.datasource.typeLabel': {
    en: 'Data source type',
    zh: '数据源类型',
  },
  'settings.datasource.typePh': { en: 'Select type', zh: '选择类型' },
  'settings.datasource.host': { en: 'Host', zh: '主机' },
  'settings.datasource.hostPh': {
    en: '127.0.0.1 or hostname',
    zh: '127.0.0.1 或域名',
  },
  'settings.datasource.port': { en: 'Port', zh: '端口' },
  'settings.datasource.username': { en: 'Username', zh: '用户名' },
  'settings.datasource.usernamePh': {
    en: 'Database user',
    zh: '数据库用户名',
  },
  'settings.datasource.password': { en: 'Password', zh: '密码' },
  'settings.datasource.errRequired': {
    en: 'Name, host, and username are required',
    zh: '名称、主机、用户名不能为空',
  },
  'settings.datasource.errPasswordNew': {
    en: 'Password is required when adding',
    zh: '新增时密码不能为空',
  },
  'settings.datasource.verifying': {
    en: 'Testing database connection…',
    zh: '正在检测数据库连接…',
  },
  'settings.datasource.loadFailed': {
    en: 'Failed to load data sources',
    zh: '加载数据源列表失败',
  },
  'settings.datasource.confirmDelete': {
    en: 'Delete data source “{{name}}”?',
    zh: '确定删除数据源「{{name}}」？',
  },
  'settings.datasource.emptyState': {
    en: 'Select a data source or click “Add data source”',
    zh: '请从左侧选择数据源进行编辑，或点击「新增数据源」添加',
  },
  'settings.task.scheduleCron': { en: 'Cron expression', zh: 'Crontab 格式' },
  'settings.task.scheduleInterval': { en: 'Interval (seconds)', zh: '间隔秒数' },
  'settings.task.formNew': { en: 'Add task', zh: '新增任务' },
  'settings.task.formEdit': { en: 'Edit task', zh: '编辑任务' },
  'settings.task.desc': {
    en: 'Cron or fixed interval; enable or disable per task',
    zh: '支持 Crontab 格式或按间隔秒数执行，每个任务可独立启用/禁用',
  },
  'settings.task.listTitle': { en: 'Tasks', zh: '任务列表' },
  'settings.task.add': { en: 'Add task', zh: '新增任务' },
  'settings.task.placeholderSelect': {
    en: 'Select a task or click “Add task”',
    zh: '请从左侧选择任务进行编辑，或点击「新增任务」添加',
  },
  'settings.task.name': { en: 'Task name', zh: '任务名称' },
  'settings.task.namePh': { en: 'e.g. DB inspection', zh: '如：数据库巡检' },
  'settings.task.scheduleType': { en: 'Schedule type', zh: '调度类型' },
  'settings.task.cronLabel': { en: 'Cron expression', zh: 'Cron 表达式' },
  'settings.task.cronPh': {
    en: '0 */6 * * * (every 6 hours)',
    zh: '0 */6 * * *  (每 6 小时)',
  },
  'settings.task.intervalLabel': { en: 'Interval seconds', zh: '间隔秒数' },
  'settings.task.scriptLabel': { en: 'Script', zh: '执行脚本' },
  'settings.task.scriptPh': { en: 'e.g. inspection.py', zh: '如 inspection.py' },
  'settings.task.scriptPick': { en: 'Available:', zh: '可选：' },
  'settings.task.scriptDirHint': {
    en: 'Scripts live under app/api/task_scripts/',
    zh: '脚本需放在 app/api/task_scripts/ 目录下',
  },
  'settings.task.enableTask': { en: 'Task enabled', zh: '启用任务' },
  'settings.task.runNow': { en: 'Run now', zh: '手动执行' },
  'settings.task.running': { en: 'Running…', zh: '执行中…' },
  'settings.task.errName': { en: 'Enter a task name', zh: '请输入任务名称' },
  'settings.task.errCron': {
    en: 'Cron requires an expression, e.g. 0 */6 * * *',
    zh: 'Crontab 格式需填写 Cron 表达式，如 0 */6 * * *',
  },
  'settings.task.errInterval': {
    en: 'Interval must be greater than 0',
    zh: '间隔秒数必须大于 0',
  },
  'settings.task.configureScriptFirst': {
    en: 'Configure a script path first',
    zh: '请先配置执行脚本',
  },
  'settings.task.triggered': { en: 'Task triggered', zh: '任务已触发执行' },
  'settings.task.loadFailed': { en: 'Failed to load tasks', zh: '加载任务列表失败' },
  'settings.task.confirmDelete': {
    en: 'Delete task “{{name}}”?',
    zh: '确定删除任务「{{name}}」？',
  },
  'settings.task.logsTitle': {
    en: 'Execution history — {{name}}',
    zh: '执行记录 — {{name}}',
  },
  'settings.task.logsButton': { en: 'Execution log', zh: '执行记录' },
  'settings.task.logsClose': { en: 'Close', zh: '关闭' },
  'settings.task.logsLoadFailed': {
    en: 'Failed to load execution log',
    zh: '加载执行记录失败',
  },
  'settings.task.logsEmpty': { en: 'No records yet', zh: '暂无执行记录' },
  'settings.task.logColStart': { en: 'Started', zh: '开始时间' },
  'settings.task.logColEnd': { en: 'Ended', zh: '结束时间' },
  'settings.task.logColStatus': { en: 'Status', zh: '状态' },
  'settings.task.logColDuration': { en: 'Duration (ms)', zh: '耗时 (ms)' },
  'settings.task.logColDetail': { en: 'Output / error', zh: '输出 / 错误' },
  'settings.task.logStatusRunning': { en: 'Running', zh: '运行中' },
  'settings.task.logStatusSuccess': { en: 'Success', zh: '成功' },
  'settings.task.logStatusFailed': { en: 'Failed', zh: '失败' },
  'settings.task.logStatusTimeout': { en: 'Timeout', zh: '超时' },
}
