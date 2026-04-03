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
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocale } from '../../contexts/LocaleContext'
import { formatMessage } from '../../i18n/messages'
import {
  createModel,
  createScheduledTask,
  deleteModel,
  deleteScheduledTask,
  fetchEmailConfig,
  fetchLlmDefaults,
  fetchModels,
  fetchScheduledTaskLogs,
  fetchScheduledTasks,
  fetchTaskScripts,
  runScheduledTask,
  saveEmailConfig,
  saveLlmDefaults,
  updateModel,
  updateScheduledTask,
  type ModelItem as ApiModelItem,
  type ScheduledTaskItem,
  type ScheduledTaskLogItem,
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
  const { t } = useLocale()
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
      setError(e instanceof Error ? e.message : t('settings.user.loadFailed'))
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [t])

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
      setError(t('settings.user.errUsername'))
      return
    }
    if (isNew && !form.password?.trim()) {
      setError(t('settings.user.errPassword'))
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
        setToastMessage(t('settings.common.saveSuccess'))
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
        setToastMessage(t('settings.common.saveSuccess'))
        setDialogOpen(false)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }, [form, isNew, editingUser, t])

  const handleDelete = useCallback(async (u: UserItem) => {
    if (!window.confirm(formatMessage(t('settings.user.confirmDelete'), { name: u.username })))
      return
    setSaving(true)
    setError(undefined)
    try {
      await deleteUser(u.id)
      setUsers((prev) => prev.filter((x) => x.id !== u.id))
      setToastMessage(t('settings.common.deleteSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.deleteFailed'))
    } finally {
      setSaving(false)
    }
  }, [t])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(timer)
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
            <h2 className={styles.contentTitle}>{t('settings.user.title')}</h2>
            <p className={styles.contentDesc}>{t('settings.user.desc')}</p>
          </div>
          <Button appearance="primary" icon={<AddRegular />} onClick={openAddDialog}>
            {t('settings.user.add')}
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
          <div className={styles.placeholder}>{t('settings.user.empty')}</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className={styles.userTable}>
              <thead>
                <tr>
                  <th className={styles.userTableTh}>ID</th>
                  <th className={styles.userTableTh}>{t('settings.user.colUsername')}</th>
                  <th className={styles.userTableTh}>{t('settings.user.colChineseName')}</th>
                  <th className={styles.userTableTh}>{t('settings.user.colAdmin')}</th>
                  <th className={styles.userTableTh}>{t('settings.user.colRemark')}</th>
                  <th className={styles.userTableTh}>{t('settings.user.colLastLogin')}</th>
                  <th className={styles.userTableTh}>{t('settings.user.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className={styles.userTableTd}>{u.id}</td>
                    <td className={styles.userTableTd}>{u.username}</td>
                    <td className={styles.userTableTd}>{u.chineseName || '-'}</td>
                    <td className={styles.userTableTd}>{u.admin ? t('settings.common.yes') : t('settings.common.no')}</td>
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
                          {t('settings.common.edit')}
                        </Button>
                        <Button
                          size="small"
                          appearance="subtle"
                          icon={<Delete16Regular />}
                          onClick={() => handleDelete(u)}
                          disabled={saving}
                        >
                          {t('settings.common.delete')}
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
            <DialogTitle>{isNew ? t('settings.user.dialogNew') : t('settings.user.dialogEdit')}</DialogTitle>
            <DialogContent>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.user.colUsername')}</Label>
                <Input
                  placeholder={t('settings.user.usernamePh')}
                  value={form.username ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, username: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('login.password')}</Label>
                <Input
                  type="password"
                  placeholder={isNew ? t('settings.common.passwordNew') : t('settings.common.passwordKeep')}
                  value={form.password ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, password: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.user.colChineseName')}</Label>
                <Input
                  placeholder={t('settings.user.chineseNamePh')}
                  value={form.chineseName ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, chineseName: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label={t('settings.user.admin')}
                  checked={form.admin ?? false}
                  onChange={(_, d) => setForm((f) => ({ ...f, admin: d.checked === true }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.user.colRemark')}</Label>
                <Input
                  placeholder={t('settings.user.remarkPh')}
                  value={form.remark ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, remark: d.value }))}
                />
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => setDialogOpen(false)}>
                {t('settings.common.cancel')}
              </Button>
              <Button appearance="primary" onClick={handleSave} disabled={saving}>
                {saving ? t('settings.common.saving') : t('settings.common.save')}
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
  const { t } = useLocale()
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpPort, setSmtpPort] = useState('465')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const cfg = await fetchEmailConfig()
      setSmtpHost(cfg.smtpHost)
      setSmtpPort(cfg.smtpPort || '465')
      setEmail(cfg.email)
      setHasPassword(cfg.hasPassword)
      setPassword('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.email.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const handleSave = useCallback(async () => {
    setSaving(true)
    setError(undefined)
    try {
      const cfg = await saveEmailConfig({
        smtpHost,
        smtpPort: smtpPort.trim() || '465',
        email,
        password,
      })
      setHasPassword(cfg.hasPassword)
      setPassword('')
      setToastMessage(t('settings.common.saveSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }, [smtpHost, smtpPort, email, password, t])

  return (
    <>
      {toastMessage && (
        <div className={styles.toast} role="status">
          <CheckmarkCircle20Filled className={styles.toastIcon} />
          {toastMessage}
        </div>
      )}
      <div className={styles.contentCard}>
        <h2 className={styles.contentTitle}>{t('settings.email.title')}</h2>
        <p className={styles.contentDesc}>{t('settings.email.desc')}</p>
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
        ) : (
          <>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.email.smtpHost')}</Label>
              <Input
                placeholder="smtp.example.com"
                value={smtpHost}
                onChange={(_, d) => setSmtpHost(d.value)}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.email.smtpPort')}</Label>
              <Input
                placeholder="465"
                value={smtpPort}
                onChange={(_, d) => setSmtpPort(d.value)}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.email.from')}</Label>
              <Input
                placeholder="noreply@example.com"
                value={email}
                onChange={(_, d) => setEmail(d.value)}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.email.password')}</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(_, d) => setPassword(d.value)}
              />
              {hasPassword ? (
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: '12px',
                    color: tokens.colorNeutralForeground3,
                  }}
                >
                  {t('settings.common.passwordKeep')}
                </p>
              ) : null}
            </div>
            <Button appearance="primary" onClick={handleSave} disabled={saving}>
              {saving ? t('settings.email.verifying') : t('settings.common.save')}
            </Button>
          </>
        )}
      </div>
    </>
  )
}

function ModelConfig() {
  const styles = useStyles()
  const { t } = useLocale()

  const initialModels = useMemo((): ModelItem[] => {
    return [
      {
        id: '1',
        name: 'DeepSeek',
        apiBase: 'https://api.deepseek.com/v1',
        apiKey: '',
        modelName: 'deepseek-chat',
      },
      {
        id: '2',
        name: 'OpenAI',
        apiBase: 'https://api.openai.com/v1',
        apiKey: '',
        modelName: 'gpt-4',
      },
      {
        id: '3',
        name: 'Ollama',
        apiBase: 'http://localhost:11434/v1',
        apiKey: '',
        modelName: 'llama3',
      },
      {
        id: '4',
        name: t('settings.model.presetAli'),
        apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        apiKey: '',
        modelName: 'qwen-turbo',
      },
    ]
  }, [t])
  const [models, setModels] = useState<ModelItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [savingDefaults, setSavingDefaults] = useState(false)
  const [defaultWorkbenchId, setDefaultWorkbenchId] = useState('')
  const [defaultSqlPerfId, setDefaultSqlPerfId] = useState('')
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<ModelItem>>({})

  const selected = selectedId ? models.find((m) => m.id === selectedId) : null
  const isNew = selectedId === 'new'

  const loadModels = useCallback(async () => {
    setLoading(true)
    setError(undefined)
    try {
      const [list, defaults] = await Promise.all([fetchModels(), fetchLlmDefaults()])
      setModels(list)
      let wb = defaults.workbenchModelId ?? ''
      let sp = defaults.sqlPerformanceModelId ?? ''
      if (list.length > 0) {
        if (!wb) wb = list[0].id
        if (!sp) sp = list[0].id
      }
      setDefaultWorkbenchId(wb)
      setDefaultSqlPerfId(sp)
      setSelectedId((prev) => (prev && list.some((m) => m.id === prev) ? prev : list[0]?.id ?? null))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.model.loadFailed'))
      setModels(initialModels)
    } finally {
      setLoading(false)
    }
  }, [initialModels, t])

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
      })
    } else if (isNew) {
      setForm({
        name: '',
        apiBase: '',
        apiKey: '',
        modelName: '',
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
        })
        setModels((prev) => [...prev, created])
        setSelectedId(created.id)
        setToastMessage(t('settings.common.saveSuccess'))
      } else if (selected) {
        const updated = await updateModel(selected.id, {
          name: form.name!.trim(),
          apiBase: form.apiBase!.trim(),
          apiKey: form.apiKey ?? '',
          modelName: form.modelName!.trim(),
        })
        setModels((prev) => prev.map((m) => (m.id === selected.id ? updated : m)))
        setSelectedId(updated.id)
        setToastMessage(t('settings.common.saveSuccess'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected, t])

  const handleSaveScenarioDefaults = useCallback(async () => {
    setSavingDefaults(true)
    setError(undefined)
    try {
      const saved = await saveLlmDefaults({
        workbenchModelId: defaultWorkbenchId,
        sqlPerformanceModelId: defaultSqlPerfId,
      })
      setDefaultWorkbenchId(saved.workbenchModelId ?? '')
      setDefaultSqlPerfId(saved.sqlPerformanceModelId ?? '')
      setToastMessage(t('settings.common.saveSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSavingDefaults(false)
    }
  }, [defaultWorkbenchId, defaultSqlPerfId, t])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(formatMessage(t('settings.model.confirmDelete'), { name: selected.name })))
      return
    setSaving(true)
    setError(undefined)
    try {
      await deleteModel(selected.id)
      const remaining = models.filter((m) => m.id !== selected.id)
      setModels(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage(t('settings.common.deleteSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.deleteFailed'))
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, models, t])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const modelNamePlaceholder =
    form.name?.includes('Ollama')
      ? t('settings.model.modelNamePhGeneric')
      : form.name?.includes('百炼') ||
          /\bbailian\b/i.test(form.name ?? '') ||
          /dashscope/i.test(form.apiBase ?? '')
        ? t('settings.model.modelNamePhQwen')
        : t('settings.model.modelNamePhOpenAI')

  return (
    <>
    {toastMessage && (
      <div className={styles.toast} role="alert">
        <CheckmarkCircle20Filled className={styles.toastIcon} />
        {toastMessage}
      </div>
    )}
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '420px' }}>
      {!loading && (
        <div className={styles.contentCard} style={{ marginBottom: '16px', flexShrink: 0 }}>
          <h3 className={styles.contentTitle} style={{ fontSize: '16px', marginTop: 0 }}>
            {t('settings.model.scenarioDefaults')}
          </h3>
          <p className={styles.contentDesc} style={{ marginBottom: '16px' }}>
            {t('settings.model.scenarioDefaultsDesc')}
          </p>
          <div className={styles.formRow}>
            <Label className={styles.formLabel}>{t('settings.model.defaultWorkbench')}</Label>
            <Dropdown
              placeholder={t('settings.model.selectScenarioModel')}
              value={
                defaultWorkbenchId
                  ? `${models.find((m) => m.id === defaultWorkbenchId)?.name ?? ''} · ${
                      models.find((m) => m.id === defaultWorkbenchId)?.modelName ?? ''
                    }`.trim() || defaultWorkbenchId
                  : t('settings.model.selectScenarioModel')
              }
              selectedOptions={defaultWorkbenchId ? [defaultWorkbenchId] : []}
              onOptionSelect={(_, d) =>
                setDefaultWorkbenchId(String(d.optionValue ?? ''))
              }
              disabled={savingDefaults || models.length === 0}
              style={{ minWidth: '240px' }}
            >
              {models.map((m) => (
                <Option key={m.id} value={m.id} text={`${m.name} · ${m.modelName}`}>
                  {m.name} · {m.modelName}
                </Option>
              ))}
            </Dropdown>
          </div>
          <div className={styles.formRow}>
            <Label className={styles.formLabel}>{t('settings.model.defaultSqlPerf')}</Label>
            <Dropdown
              placeholder={t('settings.model.selectScenarioModel')}
              value={
                defaultSqlPerfId
                  ? `${models.find((m) => m.id === defaultSqlPerfId)?.name ?? ''} · ${
                      models.find((m) => m.id === defaultSqlPerfId)?.modelName ?? ''
                    }`.trim() || defaultSqlPerfId
                  : t('settings.model.selectScenarioModel')
              }
              selectedOptions={defaultSqlPerfId ? [defaultSqlPerfId] : []}
              onOptionSelect={(_, d) => setDefaultSqlPerfId(String(d.optionValue ?? ''))}
              disabled={savingDefaults || models.length === 0}
              style={{ minWidth: '240px' }}
            >
              {models.map((m) => (
                <Option key={m.id} value={m.id} text={`${m.name} · ${m.modelName}`}>
                  {m.name} · {m.modelName}
                </Option>
              ))}
            </Dropdown>
          </div>
          <Button
            appearance="primary"
            onClick={handleSaveScenarioDefaults}
            disabled={
              savingDefaults ||
              models.length === 0 ||
              !defaultWorkbenchId ||
              !defaultSqlPerfId
            }
            style={{ marginTop: '8px' }}
          >
            {savingDefaults
              ? t('settings.model.savingScenarioDefaults')
              : t('settings.model.saveScenarioDefaults')}
          </Button>
        </div>
      )}
    <div className={styles.modelLayout}>
      <div className={styles.modelList}>
        <div className={styles.modelListHeader}>
          <span className={styles.modelListTitle}>{t('settings.model.listTitle')}</span>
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
          </div>
        ))}
        <Button
          appearance="subtle"
          size="small"
          icon={<AddRegular />}
          className={mergeClasses(styles.modelListItem, styles.modelListAdd)}
          onClick={() => setSelectedId('new')}
        >
          {t('settings.model.add')}
        </Button>
          </>
        )}
      </div>
      <div className={styles.modelForm}>
        {(selected || isNew) ? (
          <div className={styles.contentCard}>
            <h2 className={styles.contentTitle}>
              {isNew ? t('settings.model.formNew') : t('settings.model.formEdit')}
            </h2>
            <p className={styles.contentDesc}>{t('settings.model.descHint')}</p>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.model.name')}</Label>
              <Input
                placeholder={t('settings.model.namePh')}
                value={form.name ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.model.apiBase')}</Label>
              <Input
                placeholder={t('settings.model.apiBasePh')}
                value={form.apiBase ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, apiBase: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.model.apiKey')}</Label>
              <Input
                type="password"
                placeholder={t('settings.model.apiKeyPh')}
                value={form.apiKey ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, apiKey: d.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <Label className={styles.formLabel}>{t('settings.model.modelName')}</Label>
              <Input
                placeholder={modelNamePlaceholder}
                value={form.modelName ?? ''}
                onChange={(_, d) => setForm((f) => ({ ...f, modelName: d.value }))}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <Button appearance="primary" onClick={handleSave} disabled={saving}>
                {saving ? t('settings.model.verifying') : t('settings.common.save')}
              </Button>
              {selected && !isNew && (
                <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                  {t('settings.common.delete')}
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
          <div className={styles.placeholder}>{t('settings.model.placeholderSelect')}</div>
        )}
      </div>
    </div>
    </div>
    </>
  )
}

function DataSourceConfig() {
  const styles = useStyles()
  const { t } = useLocale()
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
      setError(e instanceof Error ? e.message : t('settings.datasource.loadFailed'))
      setDatasources([])
    } finally {
      setLoading(false)
    }
  }, [t])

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
      setError(t('settings.datasource.errRequired'))
      return
    }
    if (isNew && !form.password?.trim()) {
      setError(t('settings.datasource.errPasswordNew'))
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
        setToastMessage(t('settings.common.saveSuccess'))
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
        setToastMessage(t('settings.common.saveSuccess'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected, t])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(formatMessage(t('settings.datasource.confirmDelete'), { name: selected.name })))
      return
    setSaving(true)
    setError(undefined)
    try {
      await deleteDatasource(selected.id)
      const remaining = datasources.filter((d) => d.id !== selected.id)
      setDatasources(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage(t('settings.common.deleteSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.deleteFailed'))
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, datasources, t])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const handleTypeChange = useCallback(
    (code: string) => {
      const typeItem = types.find((x) => x.code === code)
      setForm((f) => ({ ...f, datasourceType: code, port: typeItem?.defaultPort ?? f.port }))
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
            <span className={styles.modelListTitle}>{t('settings.datasource.listTitle')}</span>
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
                    <span style={{ fontSize: '10px', color: tokens.colorNeutralForeground3 }}>
                      {t('settings.common.disabled')}
                    </span>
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
                {t('settings.datasource.add')}
              </Button>
            </>
          )}
        </div>
        <div className={styles.modelForm}>
          {(selected || isNew) ? (
            <div className={styles.contentCard}>
              <h2 className={styles.contentTitle}>
                {isNew ? t('settings.datasource.titleNew') : t('settings.datasource.titleEdit')}
                    </h2>
              <p className={styles.contentDesc}>{t('settings.datasource.desc')}</p>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.model.name')}</Label>
                <Input
                  placeholder={t('settings.datasource.namePh')}
                  value={form.name ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.datasource.typeLabel')}</Label>
                <Dropdown
                  placeholder={t('settings.datasource.typePh')}
                  value={
                    types.find((x) => x.code === form.datasourceType)?.name ??
                    form.datasourceType ??
                    'MySQL'
                  }
                  selectedOptions={[form.datasourceType ?? 'mysql']}
                  onOptionSelect={(_, d) => handleTypeChange((d.optionValue as string) ?? 'mysql')}
                  style={{ minWidth: '180px' }}
                >
                  {(types.length > 0 ? types : [{ code: 'mysql', name: 'MySQL', defaultPort: 3306 }]).map(
                    (typ) => (
                      <Option key={typ.code} value={typ.code} text={typ.name}>
                        {typ.name}
                      </Option>
                    )
                  )}
                </Dropdown>
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.datasource.host')}</Label>
                <Input
                  placeholder={t('settings.datasource.hostPh')}
                  value={form.host ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, host: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.datasource.port')}</Label>
                <Input
                  type="number"
                  value={String(form.port ?? '')}
                  onChange={(_, d) => setForm((f) => ({ ...f, port: d.value ? parseInt(d.value, 10) : 3306 }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.datasource.username')}</Label>
                <Input
                  placeholder={t('settings.datasource.usernamePh')}
                  value={form.user ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, user: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('login.password')}</Label>
                <Input
                  type="password"
                  placeholder={isNew ? t('settings.common.passwordNew') : t('settings.common.passwordKeep')}
                  value={form.password ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, password: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label={t('settings.common.enable')}
                  checked={form.enable ?? true}
                  onChange={(_, d) => setForm((f) => ({ ...f, enable: d.checked === true }))}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Button appearance="primary" onClick={handleSave} disabled={saving}>
                  {saving ? t('settings.datasource.verifying') : t('settings.common.save')}
                </Button>
                {selected && !isNew && (
                  <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                    {t('settings.common.delete')}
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
            <div className={styles.placeholder}>{t('settings.datasource.emptyState')}</div>
          )}
        </div>
      </div>
    </>
  )
}

function TaskConfig() {
  const styles = useStyles()
  const { t, locale } = useLocale()

  const scheduleOptions = useMemo(
    () =>
      [
        { value: 'cron' as const, label: t('settings.task.scheduleCron') },
        { value: 'interval' as const, label: t('settings.task.scheduleInterval') },
      ] as const,
    [t]
  )
  const [tasks, setTasks] = useState<ScheduledTaskItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<ScheduledTaskItem>>({})
  const [logsDialogOpen, setLogsDialogOpen] = useState(false)
  const [taskLogs, setTaskLogs] = useState<ScheduledTaskLogItem[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [logsError, setLogsError] = useState<string>()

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
      setError(e instanceof Error ? e.message : t('settings.task.loadFailed'))
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [t])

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
      setError(t('settings.task.errName'))
      return
    }
    if (form.scheduleType === 'cron' && !form.cronExpression?.trim()) {
      setError(t('settings.task.errCron'))
      return
    }
    if (form.scheduleType === 'interval' && (form.intervalSeconds == null || form.intervalSeconds < 1)) {
      setError(t('settings.task.errInterval'))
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
        setToastMessage(t('settings.common.saveSuccess'))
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
        setTasks((prev) => prev.map((tk) => (tk.id === selected.id ? updated : tk)))
        setSelectedId(updated.id)
        setToastMessage(t('settings.common.saveSuccess'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }, [form, isNew, selected, t])

  const handleDelete = useCallback(async () => {
    if (!selected || isNew) return
    if (!window.confirm(formatMessage(t('settings.task.confirmDelete'), { name: selected.name }))) return
    setSaving(true)
    setError(undefined)
    try {
      await deleteScheduledTask(selected.id)
      const remaining = tasks.filter((tk) => tk.id !== selected.id)
      setTasks(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setToastMessage(t('settings.common.deleteSuccess'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.deleteFailed'))
    } finally {
      setSaving(false)
    }
  }, [selected, isNew, tasks, t])

  const handleRunNow = useCallback(async () => {
    if (!selected || isNew) return
    if (!selected.scriptPath?.trim()) {
      setToastMessage(t('settings.task.configureScriptFirst'))
      return
    }
    setRunning(true)
    setError(undefined)
    try {
      await runScheduledTask(selected.id)
      setToastMessage(t('settings.task.triggered'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('settings.common.executeFailed'))
    } finally {
      setRunning(false)
    }
  }, [selected, isNew, t])

  const formatLogDateTime = useCallback(
    (iso: string) => {
      if (!iso) return '—'
      const ms = Date.parse(iso)
      if (Number.isNaN(ms)) return iso
      return new Date(ms).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
        hour12: false,
      })
    },
    [locale]
  )

  const taskLogStatusLabel = useCallback(
    (status: string) => {
      switch (status) {
        case 'running':
          return t('settings.task.logStatusRunning')
        case 'success':
          return t('settings.task.logStatusSuccess')
        case 'failed':
          return t('settings.task.logStatusFailed')
        case 'timeout':
          return t('settings.task.logStatusTimeout')
        default:
          return status || '—'
      }
    },
    [t]
  )

  const openTaskLogsDialog = useCallback(async () => {
    if (!selected || isNew) return
    setLogsDialogOpen(true)
    setLogsLoading(true)
    setLogsError(undefined)
    setTaskLogs([])
    try {
      const rows = await fetchScheduledTaskLogs(selected.id)
      setTaskLogs(rows)
    } catch (e) {
      setLogsError(e instanceof Error ? e.message : t('settings.task.logsLoadFailed'))
    } finally {
      setLogsLoading(false)
    }
  }, [selected, isNew, t])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 2500)
    return () => clearTimeout(timer)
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
            <span className={styles.modelListTitle}>{t('settings.task.listTitle')}</span>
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
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={mergeClasses(
                    styles.taskListItem,
                    selectedId === task.id && styles.taskListItemActive
                  )}
                  onClick={() => setSelectedId(task.id)}
                >
                  <TaskListSquareLtrRegular className={styles.taskListItemIcon} />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {task.name}
                  </span>
                  {!task.enable && (
                    <span style={{ fontSize: '10px', color: tokens.colorNeutralForeground3 }}>
                      {t('settings.common.disabled')}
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
                {t('settings.task.add')}
              </Button>
            </>
          )}
        </div>
        <div className={styles.modelForm}>
          {(selected || isNew) ? (
            <div className={styles.contentCard}>
              <h2 className={styles.contentTitle}>
                {isNew ? t('settings.task.formNew') : t('settings.task.formEdit')}
              </h2>
              <p className={styles.contentDesc}>{t('settings.task.desc')}</p>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.task.name')}</Label>
                <Input
                  placeholder={t('settings.task.namePh')}
                  value={form.name ?? ''}
                  onChange={(_, d) => setForm((f) => ({ ...f, name: d.value }))}
                />
              </div>
              <div className={styles.formRow}>
                <Label className={styles.formLabel}>{t('settings.task.scheduleType')}</Label>
                <Dropdown
                  placeholder={t('settings.common.selectType')}
                  value={scheduleOptions.find((o) => o.value === form.scheduleType)?.label ?? ''}
                  selectedOptions={[form.scheduleType ?? 'cron']}
                  onOptionSelect={(_, d) =>
                    setForm((f) => ({
                      ...f,
                      scheduleType: (d.optionValue as 'cron' | 'interval') ?? 'cron',
                    }))
                  }
                  style={{ minWidth: '180px' }}
                >
                  {scheduleOptions.map((o) => (
                    <Option key={o.value} value={o.value} text={o.label}>
                      {o.label}
                    </Option>
                  ))}
                </Dropdown>
              </div>
              {form.scheduleType === 'cron' && (
                <div className={styles.formRow}>
                  <Label className={styles.formLabel}>{t('settings.task.cronLabel')}</Label>
                  <Input
                    placeholder={t('settings.task.cronPh')}
                    value={form.cronExpression ?? ''}
                    onChange={(_, d) => setForm((f) => ({ ...f, cronExpression: d.value }))}
                  />
                </div>
              )}
              {form.scheduleType === 'interval' && (
                <div className={styles.formRow}>
                  <Label className={styles.formLabel}>{t('settings.task.intervalLabel')}</Label>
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
                <Label className={styles.formLabel}>{t('settings.task.scriptLabel')}</Label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <Input
                    placeholder={t('settings.task.scriptPh')}
                    value={form.scriptPath ?? ''}
                    onChange={(_, d) => setForm((f) => ({ ...f, scriptPath: d.value }))}
                    style={{ maxWidth: '280px' }}
                  />
                  {availableScripts.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', color: tokens.colorNeutralForeground3 }}>
                        {t('settings.task.scriptPick')}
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
                    {t('settings.task.scriptDirHint')}
                  </span>
                </div>
              </div>
              <div className={styles.formRow}>
                <Checkbox
                  label={t('settings.task.enableTask')}
                  checked={form.enable ?? true}
                  onChange={(_, d) => setForm((f) => ({ ...f, enable: d.checked === true }))}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Button appearance="primary" onClick={handleSave} disabled={saving}>
                  {saving ? t('settings.common.saving') : t('settings.common.save')}
                </Button>
                {selected && !isNew && (
                  <>
                    <Button
                      appearance="secondary"
                      onClick={handleRunNow}
                      disabled={running || !selected.scriptPath?.trim()}
                    >
                      {running ? t('settings.task.running') : t('settings.task.runNow')}
                    </Button>
                    <Button appearance="secondary" onClick={handleDelete} disabled={saving}>
                      {t('settings.common.delete')}
                    </Button>
                    <Button appearance="secondary" onClick={openTaskLogsDialog} disabled={saving}>
                      {t('settings.task.logsButton')}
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
            <div className={styles.placeholder}>{t('settings.task.placeholderSelect')}</div>
          )}
        </div>
      </div>

      <Dialog
        open={logsDialogOpen}
        onOpenChange={(_, data) => {
          setLogsDialogOpen(data.open)
          if (!data.open) {
            setTaskLogs([])
            setLogsError(undefined)
          }
        }}
        modalType="modal"
      >
        <DialogSurface style={{ maxWidth: '920px', width: 'min(920px, 94vw)' }}>
          <DialogBody>
            <DialogTitle>
              {selected && !isNew
                ? formatMessage(t('settings.task.logsTitle'), { name: selected.name })
                : t('settings.task.logsButton')}
            </DialogTitle>
            <DialogContent>
              {logsError && (
                <div
                  style={{
                    marginBottom: '12px',
                    padding: '8px 12px',
                    fontSize: '12px',
                    color: tokens.colorPaletteRedForeground1,
                    backgroundColor: tokens.colorPaletteRedBackground1,
                    borderRadius: '8px',
                  }}
                >
                  {logsError}
                </div>
              )}
              {logsLoading ? (
                <div style={{ padding: '32px', textAlign: 'center' }}>
                  <Spinner size="small" />
                </div>
              ) : taskLogs.length === 0 ? (
                <div className={styles.placeholder} style={{ padding: '24px' }}>
                  {t('settings.task.logsEmpty')}
                </div>
              ) : (
                <div style={{ overflowX: 'auto', maxHeight: 'min(420px, 55vh)', overflowY: 'auto' }}>
                  <table className={styles.userTable}>
                    <thead>
                      <tr>
                        <th className={styles.userTableTh}>{t('settings.task.logColStart')}</th>
                        <th className={styles.userTableTh}>{t('settings.task.logColEnd')}</th>
                        <th className={styles.userTableTh}>{t('settings.task.logColStatus')}</th>
                        <th className={styles.userTableTh}>{t('settings.task.logColDuration')}</th>
                        <th className={styles.userTableTh}>{t('settings.task.logColDetail')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {taskLogs.map((row) => (
                        <tr key={row.id}>
                          <td className={styles.userTableTd}>{formatLogDateTime(row.startTime)}</td>
                          <td className={styles.userTableTd}>{formatLogDateTime(row.endTime)}</td>
                          <td className={styles.userTableTd}>{taskLogStatusLabel(row.status)}</td>
                          <td className={styles.userTableTd}>
                            {row.durationMs != null ? String(row.durationMs) : '—'}
                          </td>
                          <td
                            className={styles.userTableTd}
                            style={{
                              maxWidth: '280px',
                              fontSize: '12px',
                              verticalAlign: 'top',
                            }}
                          >
                            <pre
                              style={{
                                margin: 0,
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-word',
                                fontFamily: 'var(--fontFamilyMonospace, Consolas, monospace)',
                                maxHeight: '120px',
                                overflow: 'auto',
                              }}
                            >
                              {row.executeLog || '—'}
                            </pre>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => setLogsDialogOpen(false)}>
                {t('settings.task.logsClose')}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  )
}

export default function Settings() {
  const styles = useStyles()
  const { t } = useLocale()
  const [activeTab, setActiveTab] = useState<ConfigTabId>('user')

  const configItems = useMemo(
    () =>
      [
        { id: 'user' as const, label: t('settings.nav.user'), icon: <PersonRegular /> },
        { id: 'email' as const, label: t('settings.nav.email'), icon: <MailRegular /> },
        { id: 'model' as const, label: t('settings.nav.model'), icon: <BotRegular /> },
        {
          id: 'datasource' as const,
          label: t('settings.nav.datasource'),
          icon: <DatabaseRegular />,
        },
        { id: 'task' as const, label: t('settings.nav.task'), icon: <TaskListSquareLtrRegular /> },
      ] satisfies ConfigItem[],
    [t]
  )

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
        return <div className={styles.placeholder}>{t('settings.placeholder')}</div>
    }
  }, [activeTab, t])

  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          {configItems.map((item) => (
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
