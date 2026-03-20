import {
  Button,
  Input,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Spinner,
  tokens,
} from '@fluentui/react-components'
import { GlobeRegular, ShieldCheckmarkRegular } from '@fluentui/react-icons'
import { FormEvent, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useLocale } from '../../contexts/LocaleContext'

const useStyles = makeStyles({
  root: {
    position: 'relative',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
  },
  langCorner: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    zIndex: 2,
  },
  card: {
    width: '100%',
    maxWidth: '400px',
    padding: '40px',
    borderRadius: '16px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: `0 8px 32px ${tokens.colorNeutralShadowKey}`,
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '32px',
  },
  icon: {
    width: '56px',
    height: '56px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
  },
  title: {
    fontSize: '24px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
  },
  subtitle: {
    fontSize: '14px',
    color: tokens.colorNeutralForeground3,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: 500,
    color: tokens.colorNeutralForeground2,
  },
  error: {
    fontSize: '13px',
    color: tokens.colorPaletteRedForeground1,
  },
  submit: {
    marginTop: '8px',
  },
})

export function Login() {
  const styles = useStyles()
  const { login } = useAuth()
  const { locale, setLocale, t } = useLocale()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await login(username, password)
      if (!result.ok) {
        setError(result.error || t('login.error'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.root}>
      <div className={styles.langCorner}>
        <Menu>
          <MenuTrigger disableButtonEnhancement>
            <Button
              appearance="subtle"
              size="small"
              icon={<GlobeRegular />}
              aria-label={t('language')}
              title={t('language')}
            />
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              <MenuItem onClick={() => setLocale('en')}>
                {locale === 'en' ? '✓ ' : ''}
                {t('language.en')}
              </MenuItem>
              <MenuItem onClick={() => setLocale('zh')}>
                {locale === 'zh' ? '✓ ' : ''}
                {t('language.zh')}
              </MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </div>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.icon}>
            <ShieldCheckmarkRegular fontSize={28} />
          </div>
          <span className={styles.title}>{t('login.workspaceTitle')}</span>
          <span className={styles.subtitle}>{t('login.hint')}</span>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="username">
              {t('login.username')}
            </label>
            <Input
              id="username"
              type="text"
              placeholder={t('login.usernamePlaceholder')}
              value={username}
              onChange={(_, d) => setUsername(d.value)}
              appearance="outline"
              size="large"
              autoComplete="username"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">
              {t('login.password')}
            </label>
            <Input
              id="password"
              type="password"
              placeholder={t('login.passwordPlaceholder')}
              value={password}
              onChange={(_, d) => setPassword(d.value)}
              appearance="outline"
              size="large"
              autoComplete="current-password"
            />
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <Button
            type="submit"
            appearance="primary"
            size="large"
            className={styles.submit}
            disabled={loading}
            icon={loading ? <Spinner size="tiny" /> : undefined}
          >
            {loading ? t('login.loading') : t('login.submit')}
          </Button>
        </form>
      </div>
    </div>
  )
}
