import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Input,
  Label,
  makeStyles,
  mergeClasses,
  Option,
  Spinner,
  tokens,
} from '@fluentui/react-components'
import {
  AddRegular,
  CheckmarkCircle20Filled,
  Delete16Regular,
  Edit16Regular,
  MailRegular,
  BotRegular,
  DatabaseRegular,
  PersonRegular,
  TaskListSquareLtrRegular,
} from '@fluentui/react-icons'
import { useCallback, useEffect, useState } from 'react'
import {
  createModel,
  createScheduledTask,
  deleteModel,
  deleteScheduledTask,
  fetchModels,
  fetchScheduledTasks,
  fetchTaskScripts,
  runScheduledTask,
  updateModel,
  updateScheduledTask,
  type ModelItem as ApiModelItem,
  type ScheduledTaskItem,
} from '../../services/configApi'
import {
  createDatasource,
  deleteDatasource,
  fetchDatasourceConfigs,
  fetchDatasourceDetail,
  fetchDatasourceTypes,
  updateDatasource,
  type DatasourceConfigItem,
  type DatasourceTypeItem,
} from '../../services/datasourceApi'
import {
  createUser,
  deleteUser,
  fetchUsers,
  updateUser,
  type UserItem,
} from '../../services/userApi'

export type ModelItem = ApiModelItem

type ConfigTabId = 'user' | 'email' | 'model' | 'datasource' | 'task'

interface ConfigItem {
  id: ConfigTabId
  label: string
  icon: React.ReactNode
}

const CONFIG_ITEMS: ConfigItem[] = [
  { id: 'user', label: '用户', icon: <PersonRegular /> },
  { id: 'email', label: '邮箱', icon: <MailRegular /> },
  { id: 'model', label: '模型', icon: <BotRegular /> },
  { id: 'datasource', label: '数据源配置', icon: <DatabaseRegular /> },
  { id: 'task', label: '任务配置', icon: <TaskListSquareLtrRegular /> },
]

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  layout: {
    display: 'flex',
    flex: 1,
    minHeight: 0,
  },
  sidebar: {
    width: '220px',
    flexShrink: 0,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    padding: '12px 0',
  },
  sidebarItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 16px',
    margin: '0 8px 4px',
    borderRadius: '8px',
    cursor: 'pointer',
    color: tokens.colorNeutralForeground2,
    fontSize: '14px',
    transition: 'all 150ms ease',
    '&:hover': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1,
    },
  },
  sidebarItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontWeight: 500,
  },
  sidebarIcon: {
    fontSize: '18px',
    flexShrink: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
    overflowY: 'auto',
    padding: '24px',
  },
  contentCard: {
    maxWidth: '640px',
    padding: '24px',
    borderRadius: '12px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  contentTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    marginBottom: '8px',
  },
  contentDesc: {
    fontSize: '13px',
    color: tokens.colorNeutralForeground3,
    marginBottom: '20px',
  },
  formRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginBottom: '16px',
  },
  formLabel: {
    fontSize: '13px',
    fontWeight: 500,
    color: tokens.colorNeutralForeground1,
  },
  placeholder: {
    color: tokens.colorNeutralForeground3,
    fontSize: '14px',
    padding: '48px 24px',
    textAlign: 'center',
  },
  // 模型配置内嵌布局
  modelLayout: {
    display: 'flex',
    flex: 1,
    minHeight: '420px',
  },
  modelList: {
    width: '240px',
    flexShrink: 0,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  modelListHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '4px',
  },
  modelListTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
  },
  modelListItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    color: tokens.colorNeutralForeground2,
    fontSize: '13px',
    transition: 'all 150ms ease',
    '&:hover': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1,
    },
  },
  modelListItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontWeight: 500,
  },
  modelListItemIcon: {
    fontSize: '16px',
    flexShrink: 0,
  },
  modelListAdd: {
    marginTop: '4px',
    justifyContent: 'center',
  },
  userTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  userTableTh: {
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '10px 12px',
    textAlign: 'left',
    fontWeight: 600,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  userTableTd: {
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '10px 12px',
    verticalAlign: 'middle',
  },
  userTableActions: {
    display: 'flex',
    gap: '8px',
  },
  taskListItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    color: tokens.colorNeutralForeground2,
    fontSize: '13px',
    transition: 'all 150ms ease',
    '&:hover': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1,
    },
  },
  taskListItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontWeight: 500,
  },
  taskListItemIcon: {
    fontSize: '16px',
    flexShrink: 0,
  },
  modelForm: {
    flex: 1,
    minWidth: 0,
    overflowY: 'auto',
    padding: '24px',
  },
  toast: {
    position: 'fixed',
    top: '24px',
    right: '24px',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 20px',
    borderRadius: '12px',
    boxShadow: `0 8px 24px ${tokens.colorNeutralShadowKey}`,
    backgroundColor: tokens.colorPaletteGreenBackground2,
    color: tokens.colorPaletteGreenForeground1,
    border: `1px solid ${tokens.colorPaletteGreenBorder1}`,
    fontSize: '14px',
    fontWeight: 500,
    animationName: {
      from: { opacity: 0, transform: 'translateX(24px)' },
      to: { opacity: 1, transform: 'translateX(0)' },
    },
    animationDuration: '0.3s',
    animationTimingFunction: 'ease-out',
  },
  toastIcon: {
    fontSize: '24px',
    flexShrink: 0,
  },
})

function UserConfig() {
  const styles = useStyles()
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [form, setForm] = useState<Partial<UserItem> & { password?: string }>({})

  const isNew = !editingUser

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const list = await fetchUsers()
      setUsers(list)
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载用户列表失败')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const openAddDialog = useCallback(() => {
    setEditingUser(null)
    setForm({ username: '', password: '', chineseName: '', admin: false, remark: '' })
    setDialogOpen(true)
  }, [])

  const openEditDialog = useCallback((u: UserItem) => {
    setEditingUser(u)
    setForm({
      username: u.username,
      chineseName: u.chineseName,
      admin: u.admin,
      remark: u.remark,
      password: '',
    })
    setDialogOpen(true)
  }, [])

  const handleSave = useCallback(async () => {
    if (!form.username?.trim()) {
      setError('用户名不能为空')
      return
    }
    if (isNew && !form.password?.trim()) {
      setError('密码不能为空')
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      if (isNew) {
        const created = await createUser({
          username: form.username!.trim(),
          password: form.password!.trim(),
          chineseName: form.chineseName ?? '',
          admin: form.admin ?? false,
          remark: form.remark ?? '',
        })
        setUsers((prev) => [...prev, created])
        setToastMessage('保存成功')
        setDialogOpen(false)
      } else if (editingUser) {
        const updated = await updateUser(editingUser.id, {
          username: form.username!.trim(),
          password: form.password?.trim() || undefined,
          chineseName: form.chineseName ?? '',
          admin: form.admin ?? false,
          remark: form.remark ?? '',
        })
        setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? updated : u)))
        setToastMessage('保存成功')
        setDialogOpen(false)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [form, isNew, editingUser])

  const handleDelete = useCallback(async (u: UserItem) => {
    if (!window.confirm(`确定删除用户「${u.username}」？`)) return
    setSaving(true)
    setError(undefined)
    try {
      await deleteUser(u.id)
      setUsers((prev) => prev.filter((x) => x.id !== u.id))
      setToastMessage('删除成功')
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败')
    } finally {
      setSaving(false)
    }
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const t = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(t)
  }, [toastMessage])

  return (
    <>
      {toastMessage && (
        <div className={styles.toast} role="alert">
          <CheckmarkCircle20Filled className={styles.toastIcon} />
          {toastMessage}
        </div>
      )}
      <div className={styles.contentCard} style={{ maxWidth: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h2 className={styles.contentTitle}>用户管理</h2>
            <p className={styles.contentDesc}>管理用户账号，支持新增、编辑、删除</p>
          </div>
          <Button appearance="primary" icon={<AddRegular />} onClick={openAddDialog}>
            新增用户
          </Button>
        </div>
        {error && (
          <div
            style={{
              padding: '8px 12px',
              marginBottom: '12px',
              fontSize: '12px',
              color: tokens.colorPaletteRedForeground1,
              backgroundColor: tokens.colorPaletteRedBackground1,
              borderRadius: '8px',
            }}
          >
            {error}
          </div>
        )}
        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center' }}>
            <Spinner size="small" />
          </div>
        ) : users.length === 0 ? (
          <div className={styles.placeholder}>暂无用户，点击「新增用户」添加</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className={styles.userTable}>
              <thead>
                <tr>
                  <th className={styles.userTableTh}>ID</th>
                  <th className={styles.userTableTh}>用户名</th>
                  <th className={styles.userTableTh}>中文名</th>
                  <th className={styles.userTableTh}>管理员</th>
                  <th className={styles.userTableTh}>备注</th>
                  <th className={styles.userTableTh}>最后登录</th>
                  <th className={styles.userTableTh}>操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className={styles.userTableTd}>{u.id}</td>
                    <td className={styles.userTableTd}>{u.username}</td>
                    <td className={styles.userTableTd}>{u.chineseName || '-'}</td>
                    <td className={styles.userTableTd}>{u.admin ? '是' : '否'}</td>
                    <td className={styles.userTableTd}>{u.remark || '-'}</td>
                    <td className={styles.userTableTd}>{u.lastLogin || '-'}</td>
                    <td className={styles.userTableTd}>
                      <div className={styles.userTableActions}>
                        <Button
                          size="small"
                          appearance="subtle"
                          icon={<Edit16Regular />}
                          onClick={() => openEditDialog(u)}
                          disabled={saving}
                        >
                          编辑
                        </Button>
                        <Button
                          size="small"
                          appearance="subtle"
                          icon={<Delete16Regular />}
                          onClick={() => handleDelete(u)}
                          disabled={saving}
                        >
                          删除
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={(_, data) => setDialogOpen(data.open)} modalType="modal">
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{isNew ? '新增用户' : '编辑用户'}</DialogTitle>
            <DialogContent>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>用户名</Label>
                <Input
                  placeholder="登录用户名"
                  value={form.username ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, username: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>密码</Label>
                <Input
                  type="password"
                  placeholder={isNew ? '请输入密码' : '留空则不修改'}
                  value={form.password ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, password: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>中文名</Label>
                <Input
                  placeholder="如：张三"
                  value={form.chineseName ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, chineseName: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label="管理员"
                  checked={form.admin ?? false}
                  onChange={(_, d) => setForm((f) => ({ ...f, admin: d.checked === true }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>备注</Label>
                <Input
                  placeholder="可选"
                  value={form.remark ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, remark: d.value }))}
                />
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => setDialogOpen(false)}>
                取消
              </Button>
              <Button appearance="primary" onClick={handleSave} disabled={saving}>
                {saving ? '保存中…' : '保存'}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  )
}

function EmailConfig() {
  const styles = useStyles()
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpPort, setSmtpPort] = useState('465')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  return (
    <div className={styles.contentCard}>
      <h2 className={styles.contentTitle}>邮箱配置</h2>
      <p className={styles.contentDesc}>配置告警、通知等邮件发送相关参数</p>
      <div className={styles.formRow}>
        <Label className={styles.formLabel}>SMTP 服务器</Label>
        <Input
          placeholder="smtp.example.com"
          value={smtpHost}
          onChange={(_, d) => setSmtpHost(d.value)}
        />
      </div>
      <div className={styles.formRow}>
        <Label className={styles.formLabel}>SMTP 端口</Label>
        <Input
          placeholder="465"
          value={smtpPort}
          onChange={(_, d) => setSmtpPort(d.value)}
        />
      </div>
      <div className={styles.formRow}>
        <Label className={styles.formLabel}>发件邮箱</Label>
        <Input
          placeholder="noreply@example.com"
          value={email}
          onChange={(_, d) => setEmail(d.value)}
        />
      </div>
      <div className={styles.formRow}>
        <Label className={styles.formLabel}>邮箱密码/授权码</Label>
        <Input
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(_, d) => setPassword(d.value)}
        />
      </div>
      <Button appearance="primary">保存</Button>
    </div>
  )
}

const INITIAL_MODELS: ModelItem[] = [
  {
    id: '1',
    name: 'DeepSeek',
    apiBase: 'https://api.deepseek.com/v1',
    apiKey: '',
    modelName: 'deepseek-chat',
    isDefault: true,
  },
  {
    id: '2',
    name: 'OpenAI',
    apiBase: 'https://api.openai.com/v1',
    apiKey: '',
    modelName: 'gpt-4',
    isDefault: false,
  },
  {
    id: '3',
    name: 'Ollama',
    apiBase: 'http://localhost:11434/v1',
    apiKey: '',
    modelName: 'llama3',
    isDefault: false,
  },
  {
    id: '4',
    name: '阿里百炼',
    apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: '',
    modelName: 'qwen-turbo',
    isDefault: false,
  },
]

function ModelConfig() {
  const styles = useStyles()
  const [models, setModels] = useState<ModelItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<ModelItem>>({})

  const selected = selectedId ? models.find((m) => m.id === selectedId) : null
  const isNew = selectedId === 'new'

  const loadModels = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const list = await fetchModels()
      setModels(list)
      setSelectedId((prev) => (prev && list.some((m) => m.id === prev) ? prev : list[0]?.id ?? null))
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载模型列表失败')
      setModels(INITIAL_MODELS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadModels()
  }, [loadModels])

  useEffect(() => {
    if (selected) {
      setForm({
        name: selected.name,
        apiBase: selected.apiBase,
        apiKey: selected.apiKey,
        modelName: selected.modelName,
        isDefault: selected.isDefault,
      })
    } else if (isNew) {
      setForm({
        name: '',
        apiBase: '',
        apiKey: '',
        modelName: '',
        isDefault: false,
      })
    } else {
      setForm({})
    }
  }, [selectedId, selected, isNew])

  const handleSave = useCallback(async () => {
    if (!form.name?.trim() || !form.apiBase?.trim() || !form.modelName?.trim()) return
    setSaving(true)
    setError(undefined)
    try {
      if (isNew) {
        const created = await createModel({
          name: form.name.trim(),
          apiBase: form.apiBase.trim(),
          apiKey: form.apiKey ?? '',
          modelName: form.modelName.trim(),
          isDefault: form.isDefault ?? false,
        })
        setModels((prev) => {
          const next = form.isDefault ? prev.map((m) => ({ ...m, isDefault: false })) : prev
          return [...next, created]
        })
        setSelectedId(created.id)
        setToastMessage('保存成功')
      } else if (selected) {
        const updated = await updateModel(selected.id, {
          name: form.name!.trim(),
          apiBase: form.apiBase!.trim(),
          apiKey: form.apiKey ?? '',
          modelName: form.modelName!.trim(),
          isDefault: form.isDefault ?? false,
        })
        setModels((prev) =>
          prev.map((m) =>
            m.id === selected.id ? updated : form.isDefault ? { ...m, isDefault: false } : m
          )
        )
        setSelectedId(updated.id)
        setToastMessage('保存成功')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(`确定删除模型「${selected.name}」？`)) return
    setSaving(true)
    setError(undefined)
    try {
      await deleteModel(selected.id)
      const remaining = models.filter((m) => m.id !== selected.id)
      setModels(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage('删除成功')
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败')
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, models])

  useEffect(() => {
    if (!toastMessage) return
    const t = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(t)
  }, [toastMessage])

  return (
    <>
    {toastMessage && (
      <div className={styles.toast} role="alert">
        <CheckmarkCircle20Filled className={styles.toastIcon} />
        {toastMessage}
      </div>
    )}
    <div className={styles.modelLayout}>
      <div className={styles.modelList}>
        <div className={styles.modelListHeader}>
          <span className={styles.modelListTitle}>模型列表</span>
        </div>
        {error && (
          <div style={{ padding: '8px 12px', marginBottom: '8px', fontSize: '12px', color: tokens.colorPaletteRedForeground1, backgroundColor: tokens.colorPaletteRedBackground1 }}>
            {error}
          </div>
        )}
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center' }}>
            <Spinner size="small" />
          </div>
        ) : (
          <>
        {models.map((m) => (
          <div
            key={m.id}
            className={mergeClasses(
              styles.modelListItem,
              selectedId === m.id && styles.modelListItemActive
            )}
            onClick={() => setSelectedId(m.id)}
          >
            <BotRegular className={styles.modelListItemIcon} />
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {m.name}
            </span>
            {m.isDefault && (
              <span style={{ fontSize: '10px', color: tokens.colorNeutralForeground3 }}>默认</span>
            )}
          </div>
        ))}
        <Button
          appearance="subtle"
          size="small"
          icon={<AddRegular />}
          className={mergeClasses(styles.modelListItem, styles.modelListAdd)}
          onClick={() => setSelectedId('new')}
        >
          新增模型
        </Button>
          </>
        )}
      </div>
      <div className={styles.modelForm}>
        {(selected || isNew) ? (
          <div className={styles.contentCard}>
            <h2 className={styles.contentTitle}>
              {isNew ? '新增模型' : '编辑模型'}
            </h2>
            <p className={styles.contentDesc}>
              配置 API 地址、密钥及模型标识
            </p>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>名称</Label>
              <Input
                placeholder="如：DeepSeek、OpenAI"
                value={form.name ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>API 地址</Label>
              <Input
                placeholder="https://api.openai.com/v1"
                value={form.apiBase ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, apiBase: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>API Key</Label>
              <Input
                type="password"
                placeholder="sk-..."
                value={form.apiKey ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, apiKey: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>模型标识</Label>
              <Input
                placeholder={
                  form.name?.includes('Ollama')
                    ? 'llama3.2 / qwen2.5 / deepseek 等'
                    : form.name?.includes('百炼')
                      ? 'qwen-turbo / qwen-plus / qwen-max 等'
                      : 'gpt-4 / deepseek-chat 等'
                }
                value={form.modelName ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, modelName: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Checkbox
                label="设为默认模型"
                checked={form.isDefault ?? false}
                onChange={(_, d) => setForm((f) => ({ ...f, isDefault: d.checked === true }))}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <Button appearance="primary" onClick={handleSave} disabled={saving}>
                {saving ? '保存中…' : '保存'}
              </Button>
              {selected && !isNew && (
                <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                  删除
                </Button>
              )}
            </div>
            {error && (
              <div style={{ marginTop: '12px', color: tokens.colorPaletteRedForeground1, fontSize: '13px' }}>
                {error}
              </div>
            )}
          </div>
        ) : (
          <div className={styles.placeholder}>
            请从左侧选择模型进行编辑，或点击「新增模型」添加
          </div>
        )}
      </div>
    </div>
    </>
  )
}

function DataSourceConfig() {
  const styles = useStyles()
  const [datasources, setDatasources] = useState<DatasourceConfigItem[]>([])
  const [types, setTypes] = useState<DatasourceTypeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<DatasourceConfigItem> & { user?: string; password?: string }>({})

  const selected = selectedId ? datasources.find((d) => d.id === selectedId) : null
  const isNew = selectedId === 'new'

  const loadDatasources = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const [list, typeList] = await Promise.all([
        fetchDatasourceConfigs(),
        fetchDatasourceTypes(),
      ])
      setDatasources(list)
      setTypes(typeList)
      setSelectedId((prev) =>
        prev && prev !== 'new' && list.some((d) => d.id === prev) ? prev : list[0]?.id ?? null
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载数据源列表失败')
      setDatasources([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDatasources()
  }, [loadDatasources])

  useEffect(() => {
    if (selected && !isNew) {
      fetchDatasourceDetail(selected.id)
        .then((detail) => {
          setForm({
            name: detail.name,
            host: detail.host,
            port: detail.port,
            user: detail.user,
            password: '',
            datasourceType: detail.datasourceType,
            enable: detail.enable,
          })
        })
        .catch(() => setForm({}))
    } else if (isNew) {
      const defaultType = types[0]
      setForm({
        name: '',
        host: '',
        port: defaultType?.defaultPort ?? 3306,
        user: '',
        password: '',
        datasourceType: defaultType?.code ?? 'mysql',
        enable: true,
      })
    } else {
      setForm({})
    }
  }, [selectedId, selected, isNew, types])

  const handleSave = useCallback(async () => {
    if (!form.name?.trim() || !form.host?.trim() || !form.user?.trim()) {
      setError('名称、主机、用户名不能为空')
      return
    }
    if (isNew && !form.password?.trim()) {
      setError('新增时密码不能为空')
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      if (isNew) {
        const created = await createDatasource({
          name: form.name!.trim(),
          host: form.host!.trim(),
          port: form.port ?? 3306,
          user: form.user!.trim(),
          password: form.password!,
          datasourceType: form.datasourceType ?? 'mysql',
          enable: form.enable ?? true,
        })
        setDatasources((prev) => [...prev, created])
        setSelectedId(created.id)
        setToastMessage('保存成功')
      } else if (selected) {
        const updated = await updateDatasource(selected.id, {
          name: form.name!.trim(),
          host: form.host!.trim(),
          port: form.port ?? 3306,
          user: form.user!.trim(),
          password: form.password?.trim() || undefined,
          datasourceType: form.datasourceType ?? 'mysql',
          enable: form.enable ?? true,
        })
        setDatasources((prev) => prev.map((d) => (d.id === selected.id ? updated : d)))
        setSelectedId(updated.id)
        setToastMessage('保存成功')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(`确定删除数据源「${selected.name}」？`)) return
    setSaving(true)
    setError(undefined)
    try {
      await deleteDatasource(selected.id)
      const remaining = datasources.filter((d) => d.id !== selected.id)
      setDatasources(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage('删除成功')
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败')
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, datasources])

  useEffect(() => {
    if (!toastMessage) return
    const t = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(t)
  }, [toastMessage])

  const handleTypeChange = useCallback(
    (code: string) => {
      const t = types.find((x) => x.code === code)
      setForm((f) => ({ ...f, datasourceType: code, port: t?.defaultPort ?? f.port }))
    },
    [types]
  )

  return (
    <>
      {toastMessage && (
        <div className={styles.toast} role="alert">
          <CheckmarkCircle20Filled className={styles.toastIcon} />
          {toastMessage}
        </div>
      )}
      <div className={styles.modelLayout}>
        <div className={styles.modelList}>
          <div className={styles.modelListHeader}>
            <span className={styles.modelListTitle}>数据源列表</span>
          </div>
          {error && (
            <div
              style={{
                padding: '8px 12px',
                marginBottom: '8px',
                fontSize: '12px',
                color: tokens.colorPaletteRedForeground1,
                backgroundColor: tokens.colorPaletteRedBackground1,
              }}
            >
              {error}
            </div>
          )}
          {loading ? (
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <Spinner size="small" />
            </div>
          ) : (
            <>
              {datasources.map((d) => (
                <div
                  key={d.id}
                  className={mergeClasses(
                    styles.modelListItem,
                    selectedId === d.id && styles.modelListItemActive
                  )}
                  onClick={() => setSelectedId(d.id)}
                >
                  <DatabaseRegular className={styles.modelListItemIcon} />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.name || `${d.host}:${d.port}`}
                  </span>
                  {!d.enable && (
                    <span style={{ fontSize: '10px', color: tokens.colorNeutralForeground3 }}>已禁用</span>
                  )}
                </div>
              ))}
              <Button
                appearance="subtle"
                size="small"
                icon={<AddRegular />}
                className={mergeClasses(styles.modelListItem, styles.modelListAdd)}
                onClick={() => setSelectedId('new')}
              >
                新增数据源
              </Button>
            </>
          )}
        </div>
        <div className={styles.modelForm}>
          {(selected || isNew) ? (
            <div className={styles.contentCard}>
              <h2 className={styles.contentTitle}>{isNew ? '新增数据源' : '编辑数据源'}</h2>
              <p className={styles.contentDesc}>
                配置数据库连接信息，数据源类型从预设列表选择
              </p>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>名称</Label>
                <Input
                  placeholder="如：生产库、测试库"
                  value={form.name ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>数据源类型</Label>
                <Dropdown
                  placeholder="选择类型"
                  value={types.find((t) => t.code === form.datasourceType)?.name ?? form.datasourceType ?? 'MySQL'}
                  selectedOptions={[form.datasourceType ?? 'mysql']}
                  onOptionSelect={(_, d) => handleTypeChange((d.optionValue as string) ?? 'mysql')}
                  style={{ minWidth: '180px' }}
                >
                  {(types.length > 0 ? types : [{ code: 'mysql', name: 'MySQL', defaultPort: 3306 }]).map((t) => (
                    <Option key={t.code} value={t.code} text={t.name}>
                      {t.name}
                    </Option>
                  ))}
                </Dropdown>
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>主机</Label>
                <Input
                  placeholder="127.0.0.1 或域名"
                  value={form.host ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, host: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>端口</Label>
                <Input
                  type="number"
                  value={String(form.port ?? '')}
                  onChange={(_, d) => setForm((f) => ({ ...f, port: d.value ? parseInt(d.value, 10) : 3306 }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>用户名</Label>
                <Input
                  placeholder="数据库用户名"
                  value={form.user ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, user: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>密码</Label>
                <Input
                  type="password"
                  placeholder={isNew ? '请输入密码' : '留空则不修改'}
                  value={form.password ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, password: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label="启用"
                  checked={form.enable ?? true}
                  onChange={(_, d) => setForm((f) => ({ ...f, enable: d.checked === true }))}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Button appearance="primary" onClick={handleSave} disabled={saving}>
                  {saving ? '保存中…' : '保存'}
                </Button>
                {selected && !isNew && (
                  <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                    删除
                  </Button>
                )}
              </div>
              {error && (
                <div
                  style={{
                    marginTop: '12px',
                    color: tokens.colorPaletteRedForeground1,
                    fontSize: '13px',
                  }}
                >
                  {error}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.placeholder}>
              请从左侧选择数据源进行编辑，或点击「新增数据源」添加
            </div>
          )}
        </div>
      </div>
    </>
  )
}

const SCHEDULE_OPTIONS = [
  { value: 'cron', label: 'Crontab 格式' },
  { value: 'interval', label: '间隔秒数' },
] as const

function TaskConfig() {
  const styles = useStyles()
  const [tasks, setTasks] = useState<ScheduledTaskItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<ScheduledTaskItem>>({})

  const selected = selectedId ? tasks.find((t) => t.id === selectedId) : null
  const isNew = selectedId === 'new'

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const list = await fetchScheduledTasks()
      setTasks(list)
      setSelectedId((prev) =>
        prev && prev !== 'new' && list.some((t) => t.id === prev) ? prev : list[0]?.id ?? null
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载任务列表失败')
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [])

  const [availableScripts, setAvailableScripts] = useState<string[]>([])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  useEffect(() => {
    fetchTaskScripts()
      .then(setAvailableScripts)
      .catch(() => setAvailableScripts([]))
  }, [])

  useEffect(() => {
    if (selected) {
      setForm({
        name: selected.name,
        scheduleType: selected.scheduleType,
        cronExpression: selected.cronExpression,
        intervalSeconds: selected.intervalSeconds,
        taskType: selected.taskType,
        scriptPath: selected.scriptPath,
        enable: selected.enable,
      })
    } else if (isNew) {
      setForm({
        name: '',
        scheduleType: 'cron',
        cronExpression: '',
        intervalSeconds: 3600,
        taskType: 'inspection',
        scriptPath: '',
        enable: true,
      })
    } else {
      setForm({})
    }
  }, [selectedId, selected, isNew])

  const handleSave = useCallback(async () => {
    if (!form.name?.trim()) {
      setError('请输入任务名称')
      return
    }
    if (form.scheduleType === 'cron' && !form.cronExpression?.trim()) {
      setError('Crontab 格式需填写 Cron 表达式，如 0 */6 * * *')
      return
    }
    if (form.scheduleType === 'interval' && (form.intervalSeconds == null || form.intervalSeconds < 1)) {
      setError('间隔秒数必须大于 0')
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      if (isNew) {
        const created = await createScheduledTask({
          name: form.name.trim(),
          scheduleType: form.scheduleType ?? 'cron',
          cronExpression: form.scheduleType === 'cron' ? (form.cronExpression ?? '').trim() : '',
          intervalSeconds:
            form.scheduleType === 'interval' ? (form.intervalSeconds ?? 3600) : null,
          taskType: form.taskType ?? 'inspection',
          scriptPath: form.scriptPath ?? '',
          enable: form.enable ?? true,
        })
        setTasks((prev) => [...prev, created])
        setSelectedId(created.id)
        setToastMessage('保存成功')
      } else if (selected) {
        const updated = await updateScheduledTask(selected.id, {
          name: form.name!.trim(),
          scheduleType: form.scheduleType ?? 'cron',
          cronExpression: form.scheduleType === 'cron' ? (form.cronExpression ?? '').trim() : '',
          intervalSeconds:
            form.scheduleType === 'interval' ? (form.intervalSeconds ?? 3600) : null,
          taskType: form.taskType ?? 'inspection',
          scriptPath: form.scriptPath ?? '',
          enable: form.enable ?? true,
        })
        setTasks((prev) => prev.map((t) => (t.id === selected.id ? updated : t)))
        setSelectedId(updated.id)
        setToastMessage('保存成功')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(`确定删除任务「${selected.name}」？`)) return
    setSaving(true)
    setError(undefined)
    try {
      await deleteScheduledTask(selected.id)
      const remaining = tasks.filter((t) => t.id !== selected.id)
      setTasks(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage('删除成功')
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败')
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, tasks])

  const handleRunNow = useCallback(async () => {
    if (!selected || isNew) return
    if (!selected.scriptPath?.trim()) {
      setToastMessage('请先配置执行脚本')
      return
    }
    setRunning(true)
    setError(undefined)
    try {
      await runScheduledTask(selected.id)
      setToastMessage('任务已触发执行')
    } catch (e) {
      setError(e instanceof Error ? e.message : '执行失败')
    } finally {
      setRunning(false)
    }
  }, [selected, isNew])

  useEffect(() => {
    if (!toastMessage) return
    const t = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(t)
  }, [toastMessage])

  return (
    <>
      {toastMessage && (
        <div className={styles.toast} role="alert">
          <CheckmarkCircle20Filled className={styles.toastIcon} />
          {toastMessage}
        </div>
      )}
      <div className={styles.modelLayout}>
        <div className={styles.modelList}>
          <div className={styles.modelListHeader}>
            <span className={styles.modelListTitle}>任务列表</span>
          </div>
          {error && (
            <div
              style={{
                padding: '8px 12px',
                marginBottom: '8px',
                fontSize: '12px',
                color: tokens.colorPaletteRedForeground1,
                backgroundColor: tokens.colorPaletteRedBackground1,
              }}
            >
              {error}
            </div>
          )}
          {loading ? (
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <Spinner size="small" />
            </div>
          ) : (
            <>
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className={mergeClasses(
                    styles.taskListItem,
                    selectedId === t.id && styles.taskListItemActive
                  )}
                  onClick={() => setSelectedId(t.id)}
                >
                  <TaskListSquareLtrRegular className={styles.taskListItemIcon} />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.name}
                  </span>
                  {!t.enable && (
                    <span style={{ fontSize: '10px', color: tokens.colorNeutralForeground3 }}>
                      已禁用
                    </span>
                  )}
                </div>
              ))}
              <Button
                appearance="subtle"
                size="small"
                icon={<AddRegular />}
                className={mergeClasses(styles.taskListItem, styles.modelListAdd)}
                onClick={() => setSelectedId('new')}
              >
                新增任务
              </Button>
            </>
          )}
        </div>
        <div className={styles.modelForm}>
          {(selected || isNew) ? (
            <div className={styles.contentCard}>
              <h2 className={styles.contentTitle}>{isNew ? '新增任务' : '编辑任务'}</h2>
              <p className={styles.contentDesc}>
                支持 Crontab 格式或按间隔秒数执行，每个任务可独立启用/禁用
              </p>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>任务名称</Label>
                <Input
                  placeholder="如：数据库巡检"
                  value={form.name ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>调度类型</Label>
                <Dropdown
                  placeholder="选择类型"
                  value={SCHEDULE_OPTIONS.find((o) => o.value === form.scheduleType)?.label ?? ''}
                  selectedOptions={[form.scheduleType ?? 'cron']}
                  onOptionSelect={(_, d) =>
                    setForm((f) => ({
                      ...f,
                      scheduleType: (d.optionValue as 'cron' | 'interval') ?? 'cron',
                    }))
                  }
                  style={{ minWidth: '180px' }}
                >
                  {SCHEDULE_OPTIONS.map((o) => (
                    <Option key={o.value} value={o.value} text={o.label}>
                      {o.label}
                    </Option>
                  ))}
                </Dropdown>
              </div>
              {form.scheduleType === 'cron' && (
                <div className={styles.formRow}>
                  <Label className={styles.formLabel}>Cron 表达式</Label>
                  <Input
                    placeholder="0 */6 * * *  (每 6 小时)"
                    value={form.cronExpression ?? ''}
                    onChange={(_, d) => setForm((f) => ({ ...f, cronExpression: d.value }))}
                  />
                </div>
              )}
              {form.scheduleType === 'interval' && (
                <div className={styles.formRow}>
                  <Label className={styles.formLabel}>间隔秒数</Label>
                  <Input
                    type="number"
                    min={1}
                    placeholder="3600"
                    value={String(form.intervalSeconds ?? '')}
                    onChange={(_, d) =>
                      setForm((f) => ({
                        ...f,
                        intervalSeconds: d.value ? parseInt(d.value, 10) : undefined,
                      }))
                    }
                  />
                </div>
              )}
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>执行脚本</Label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <Input
                    placeholder="如 inspection.py"
                    value={form.scriptPath ?? ''}
                    onChange={(_, d) => setForm((f) => ({ ...f, scriptPath: d.value }))}
                    style={{ maxWidth: '280px' }}
                  />
                  {availableScripts.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', color: tokens.colorNeutralForeground3 }}>
                        可选：
                      </span>
                      {availableScripts.map((s) => (
                        <Button
                          key={s}
                          size="small"
                          appearance="subtle"
                          onClick={() => setForm((f) => ({ ...f, scriptPath: s }))}
                        >
                          {s}
                        </Button>
                      ))}
                    </div>
                  )}
                  <span style={{ fontSize: '12px', color: tokens.colorNeutralForeground3 }}>
                    脚本需放在 app/api/task_scripts/ 目录下
                  </span>
                </div>
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label="启用任务"
                  checked={form.enable ?? true}
                  onChange={(_, d) => setForm((f) => ({ ...f, enable: d.checked === true }))}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Button appearance="primary" onClick={handleSave} disabled={saving}>
                  {saving ? '保存中…' : '保存'}
                </Button>
                {selected && !isNew && (
                  <>
                    <Button
                      appearance="secondary"
                      onClick={handleRunNow}
                      disabled={running || !selected.scriptPath?.trim()}
                    >
                      {running ? '执行中…' : '手动执行'}
                    </Button>
                    <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                      删除
                    </Button>
                  </>
                )}
              </div>
              {error && (
                <div
                  style={{
                    marginTop: '12px',
                    color: tokens.colorPaletteRedForeground1,
                    fontSize: '13px',
                  }}
                >
                  {error}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.placeholder}>
              请从左侧选择任务进行编辑，或点击「新增任务」添加
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function Settings() {
  const styles = useStyles()
  const [activeTab, setActiveTab] = useState<ConfigTabId>('user')

  const renderContent = useCallback(() => {
    switch (activeTab) {
      case 'user':
        return <UserConfig />
      case 'email':
        return <EmailConfig />
      case 'model':
        return <ModelConfig />
      case 'datasource':
        return <DataSourceConfig />
      case 'task':
        return <TaskConfig />
      default:
        return <div className={styles.placeholder}>请选择配置项</div>
    }
  }, [activeTab])

  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          {CONFIG_ITEMS.map((item) => (
            <div
              key={item.id}
              className={mergeClasses(
                styles.sidebarItem,
                activeTab === item.id && styles.sidebarItemActive
              )}
              onClick={() => setActiveTab(item.id)}
            >
              <span className={styles.sidebarIcon}>{item.icon}</span>
              {item.label}
            </div>
          ))}
        </aside>
        <main className={styles.content}>{renderContent()}</main>
      </div>
    </div>
  )
}
