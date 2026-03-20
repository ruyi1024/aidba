import {
  Button,
  Input,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  mergeClasses,
  tokens,
} from '@fluentui/react-components'
import {
  ChatRegular,
  GlobeRegular,
  PanelLeftContractRegular,
  PanelLeftExpandRegular,
  PersonCircleRegular,
  RocketRegular,
  SearchRegular,
  SettingsRegular,
  ShieldCheckmarkRegular,
  SignOutRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from '@fluentui/react-icons'
import { PropsWithChildren, useEffect, useState } from 'react'
import { useLocale } from '../contexts/LocaleContext'
import type { MessageKey } from '../i18n/messages'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { ThemeMode } from '../theme'

type AppShellProps = PropsWithChildren<{
  mode: ThemeMode
  onToggleMode: () => void
}>

const SIDEBAR_WIDTH = 260
const SIDEBAR_COLLAPSED_WIDTH = 64

const useStyles = makeStyles({
  shell: {
    minHeight: '100vh',
    color: tokens.colorNeutralForeground1,
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: `${SIDEBAR_WIDTH}px 1fr`,
    minHeight: '100vh',
  },
  layoutCollapsed: {
    gridTemplateColumns: `${SIDEBAR_COLLAPSED_WIDTH}px 1fr`,
  },
  // ========== SIDEBAR ==========
  nav: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px 16px',
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    backdropFilter: 'blur(12px)',
    backgroundColor: tokens.colorNeutralBackground2,
    transition: 'padding 150ms ease',
  },
  navCollapsed: {
    padding: '20px 12px',
  },
  navMain: {
    flex: 1,
    minHeight: 0,
  },
  navFooter: {
    marginTop: 'auto',
    paddingTop: '16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  configLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    marginBottom: '8px',
    borderRadius: '8px',
    textDecoration: 'none',
    color: tokens.colorNeutralForeground2,
    fontSize: '13px',
    transition: 'all 150ms ease',
    '&:hover': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1,
    },
  },
  configLinkCollapsed: {
    justifyContent: 'center',
    padding: '10px',
  },
  configLinkActive: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontWeight: 500,
  },
  configIcon: {
    fontSize: '18px',
    flexShrink: 0,
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: tokens.colorNeutralBackground3,
    transition: 'all 150ms ease',
  },
  userSectionCollapsed: {
    justifyContent: 'center',
    padding: '10px',
  },
  userAvatar: {
    width: '36px',
    height: '36px',
    minWidth: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontSize: '20px',
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userInfoHidden: {
    display: 'none',
  },
  userName: {
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userSub: {
    fontSize: '11px',
    color: tokens.colorNeutralForeground3,
    marginTop: '1px',
  },
  logoutBtn: {
    minWidth: '32px',
    minHeight: '32px',
    padding: 0,
    color: tokens.colorNeutralForeground2,
    '&:hover': {
      color: tokens.colorPaletteRedForeground1,
    },
  },
  collapseTrigger: {
    position: 'absolute',
    right: '-12px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '24px',
    height: '24px',
    minWidth: '24px',
    padding: 0,
    borderRadius: '50%',
    boxShadow: `0 1px 4px ${tokens.colorNeutralShadowKey}`,
    zIndex: 10,
  },
  // ========== BRAND ==========
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 12px',
    borderRadius: '12px',
    backgroundColor: tokens.colorBrandBackground2,
    border: `1px solid ${tokens.colorBrandStroke2}`,
    marginBottom: '20px',
    transition: 'padding 150ms ease',
  },
  brandCollapsed: {
    padding: '12px',
    justifyContent: 'center',
  },
  brandIcon: {
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '10px',
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    fontSize: '20px',
  },
  brandInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  brandInfoHidden: {
    display: 'none',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: tokens.colorPaletteGreenBackground3,
    boxShadow: `0 0 6px ${tokens.colorPaletteGreenBackground3}`,
  },
  brandTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: tokens.colorBrandForeground1,
  },
  brandSub: {
    fontSize: '11px',
    color: tokens.colorNeutralForeground3,
  },
  // ========== NAV ITEMS ==========
  navSectionTitle: {
    fontSize: '11px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground3,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    margin: '16px 12px 8px',
  },
  navSectionTitleHidden: {
    display: 'none',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '8px',
    textDecoration: 'none',
    color: tokens.colorNeutralForeground2,
    border: '1px solid transparent',
    transitionProperty: 'all',
    transitionDuration: '150ms',
    '&:hover': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1,
    },
  },
  navItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
    borderTopColor: tokens.colorBrandStroke1,
    borderRightColor: tokens.colorBrandStroke1,
    borderBottomColor: tokens.colorBrandStroke1,
    borderLeftColor: tokens.colorBrandStroke1,
    color: tokens.colorNeutralForeground1,
    fontWeight: 500,
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: '50%',
      transform: 'translateY(-50%)',
      width: '3px',
      height: '20px',
      borderRadius: '0 2px 2px 0',
      backgroundColor: tokens.colorBrandBackground,
    },
  },
  navItemIcon: {
    color: tokens.colorBrandForeground1,
    fontSize: '18px',
    flexShrink: 0,
  },
  navItemCollapsed: {
    justifyContent: 'center',
    padding: '10px',
  },
  navItemLabelHidden: {
    display: 'none',
  },
  // ========== CONTENT ==========
  content: {
    display: 'grid',
    gridTemplateRows: '56px 1fr',
    minWidth: 0,
  },
  // ========== TOP BAR ==========
  topbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 20px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    backdropFilter: 'blur(12px)',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  backButton: {
    minWidth: 'auto',
  },
  pageTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: tokens.colorBrandForeground1,
  },
  breadcrumbs: {
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
  },
  // ========== ACTIONS ==========
  actions: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  search: {
    width: '280px',
    maxWidth: '30vw',
  },
  // ========== PAGE ==========
  page: {
    padding: '20px',
    minWidth: 0,
    overflowY: 'auto',
  },
})

function NavItem({
  to,
  label,
  icon,
  matchPaths,
  collapsed,
}: {
  to: string
  label: string
  icon: React.ReactNode
  matchPaths?: string[]
  collapsed?: boolean
}) {
  const classes = useStyles()
  const location = useLocation()
  const isActive = matchPaths
    ? matchPaths.includes(location.pathname)
    : undefined
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      className={({ isActive: linkActive }) =>
        mergeClasses(
          classes.navItem,
          (isActive !== undefined ? isActive : linkActive) && classes.navItemActive,
          collapsed && classes.navItemCollapsed
        )
      }
      style={{ position: 'relative' }}
    >
      <span className={classes.navItemIcon}>{icon}</span>
      <span className={collapsed ? classes.navItemLabelHidden : undefined}>{label}</span>
    </NavLink>
  )
}

const STORAGE_KEY = 'aidba-sidebar-collapsed'

export function AppShell({ mode, onToggleMode, children }: AppShellProps) {
  const classes = useStyles()
  const location = useLocation()
  const navigate = useNavigate()
  const { logout, username, isAdmin } = useAuth()
  const { locale, setLocale, t } = useLocale()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(collapsed))
    } catch {
      // ignore
    }
  }, [collapsed])

  const pageTitleKey: Record<string, MessageKey> = {
    '/': 'page.title.home',
    '/workbench': 'page.title.home',
    '/sql-performance': 'page.title.sqlPerformance',
    '/settings': 'page.title.settings',
    '/files': 'page.title.files',
    '/review': 'page.title.review',
    '/inspection': 'page.title.inspection',
  }
  const pageTitle = t(pageTitleKey[location.pathname] ?? 'page.title.home')

  const breadcrumbKey: Record<string, MessageKey> = {
    '/review': 'page.breadcrumb.review',
    '/ai-query-data': 'page.breadcrumb.aiQuery',
    '/sql-performance': 'page.breadcrumb.sqlPerformance',
    '/settings': 'page.breadcrumb.settings',
    '/files': 'page.breadcrumb.files',
    '/inspection': 'page.breadcrumb.inspection',
  }
  const breadcrumbLabel = t(breadcrumbKey[location.pathname] ?? 'page.breadcrumb.chat')

  return (
    <div className={classes.shell}>
      <div
        className={mergeClasses(classes.layout, collapsed && classes.layoutCollapsed)}
      >
        <aside
          className={mergeClasses(classes.nav, collapsed && classes.navCollapsed)}
        >
          <div className={classes.navMain}>
            <div
              className={mergeClasses(classes.brand, collapsed && classes.brandCollapsed)}
            >
              <div className={classes.brandIcon}>
                <ShieldCheckmarkRegular />
              </div>
              <div
                className={mergeClasses(
                  classes.brandInfo,
                  collapsed && classes.brandInfoHidden
                )}
              >
                <div className={classes.statusRow}>
                  <span className={classes.statusDot} />
                  <span className={classes.brandTitle}>AIDBA</span>
                </div>
                <span className={classes.brandSub}>{t('app.brandSubtitle')}</span>
              </div>
            </div>

            <div
              className={mergeClasses(
                classes.navSectionTitle,
                collapsed && classes.navSectionTitleHidden
              )}
            >
              {t('nav.sectionWorkbench')}
            </div>
            <NavItem
              to="/"
              label={t('nav.workbench')}
              icon={<ChatRegular />}
              matchPaths={['/', '/workbench']}
              collapsed={collapsed}
            />
            <NavItem
              to="/sql-performance"
              label={t('nav.sqlPerformance')}
              icon={<RocketRegular />}
              matchPaths={['/sql-performance']}
              collapsed={collapsed}
            />
          </div>

          <div className={classes.navFooter}>
            {isAdmin && (
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  mergeClasses(
                    classes.configLink,
                    collapsed && classes.configLinkCollapsed,
                    isActive && classes.configLinkActive
                  )
                }
                title={collapsed ? t('nav.settings') : undefined}
              >
                <SettingsRegular className={classes.configIcon} />
                <span className={collapsed ? classes.navItemLabelHidden : undefined}>
                  {t('nav.settings')}
                </span>
              </NavLink>
            )}
            <div
              className={mergeClasses(
                classes.userSection,
                collapsed && classes.userSectionCollapsed
              )}
              title={collapsed ? `${username} · ${t('user.logout')}` : undefined}
            >
              <div className={classes.userAvatar}>
                <PersonCircleRegular />
              </div>
              <div
                className={mergeClasses(
                  classes.userInfo,
                  collapsed && classes.userInfoHidden
                )}
              >
                <div className={classes.userName}>{username}</div>
                <div className={classes.userSub}>{t('user.loggedIn')}</div>
              </div>
              <Button
                appearance="subtle"
                size="small"
                className={classes.logoutBtn}
                icon={<SignOutRegular />}
                onClick={logout}
                title={t('user.logoutTitle')}
              />
            </div>
          </div>

          <Button
            appearance="secondary"
            size="small"
            className={classes.collapseTrigger}
            icon={collapsed ? <PanelLeftExpandRegular /> : <PanelLeftContractRegular />}
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          />
        </aside>

        <div className={classes.content}>
          <header className={classes.topbar}>
            <div className={classes.titleSection}>
              {!['/', '/workbench', '/ai-query-data', '/sql-performance', '/settings'].includes(location.pathname) && (
                <Button
                  appearance="subtle"
                  size="small"
                  className={classes.backButton}
                  onClick={() => navigate(-1)}
                >
                  {t('page.back')}
                </Button>
              )}
              <span className={classes.pageTitle}>{pageTitle}</span>
              <span className={classes.breadcrumbs}>/ {breadcrumbLabel}</span>
            </div>
            <div className={classes.actions}>
              <Input
                className={classes.search}
                size="small"
                contentBefore={<SearchRegular />}
                placeholder={t('search.placeholder')}
              />
              <Button
                appearance="subtle"
                size="small"
                icon={<SignOutRegular />}
                onClick={logout}
                title={t('user.logoutTitle')}
              >
                {t('user.logout')}
              </Button>
              <Button appearance="subtle" size="small" onClick={onToggleMode}>
                {mode === 'dark' ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <WeatherSunnyRegular />
                    {t('theme.light')}
                  </span>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <WeatherMoonRegular />
                    {t('theme.dark')}
                  </span>
                )}
              </Button>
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
          </header>
          <main className={classes.page}>{children}</main>
        </div>
      </div>
    </div>
  )
}
