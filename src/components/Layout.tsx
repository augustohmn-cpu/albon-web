import {
  ChartColumn,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Settings,
  TriangleAlert,
  Truck,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/context'
import { AppLogo, LogoMark } from '@/components/AppLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Tooltip, TooltipProvider } from '@/components/ui/tooltip'
import { hasRole, ROLE_LABELS, type Role } from '@/lib/types'
import { useIncompleteLots } from '@/lib/useIncompleteLots'
import { useSidebarCollapsed } from '@/lib/useSidebarCollapsed'
import { cn } from '@/lib/utils'

interface MenuItem {
  to: string
  label: string
  icon: ReactNode
  roles: Role[]
  /** Shows the number of incomplete lots next to the label. */
  incompleteCount?: boolean
}

interface MenuGroup {
  label: string
  items: MenuItem[]
}

const ALL: Role[] = ['OFFICE', 'WAREHOUSE', 'PRODUCTION', 'VIEWER']

const MENU: MenuGroup[] = [
  {
    label: 'Produção',
    items: [
      { to: '/', label: 'Painel', icon: <ChartColumn />, roles: ['OFFICE', 'VIEWER'] },
      { to: '/shipments', label: 'Remessas', icon: <Package />, roles: ALL },
      {
        to: '/incomplete',
        label: 'Incompletos',
        icon: <TriangleAlert />,
        roles: ALL,
        incompleteCount: true,
      },
    ],
  },
  {
    label: 'Expedição',
    items: [
      { to: '/loads', label: 'Cargas', icon: <Truck />, roles: ['OFFICE', 'WAREHOUSE'] },
      { to: '/invoices', label: 'Fila de NF', icon: <ReceiptText />, roles: ['OFFICE'] },
    ],
  },
  {
    label: 'Sistema',
    items: [{ to: '/settings', label: 'Ajustes', icon: <Settings />, roles: ['ADMIN'] }],
  },
]

export function Layout() {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const { collapsed, toggle } = useSidebarCollapsed()
  if (!user) return null

  return (
    <TooltipProvider>
      <div className="bg-background bg-dots min-h-svh">
        <a
          href="#content"
          className="bg-primary text-primary-foreground sr-only z-[60] rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Pular para o conteúdo
        </a>

        {/* Tablets and computers: sidebar that collapses to icons */}
        <aside
          className={cn(
            'bg-sidebar fixed inset-y-0 left-0 z-30 hidden flex-col border-r transition-[width] duration-200 md:flex',
            collapsed ? 'w-[4.5rem]' : 'w-64',
          )}
        >
          <SidebarContent collapsed={collapsed} onToggleCollapsed={toggle} />
        </aside>

        {/* Phones: top bar + drawer */}
        <header className="bg-sidebar/85 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-2 backdrop-blur-md md:hidden">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </Button>
          <NavLink to="/" aria-label="Início">
            <AppLogo />
          </NavLink>
          <div className="ml-auto">
            <QuickUserAction />
          </div>
        </header>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent title="Menu">
            <SidebarContent collapsed={false} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        <div
          className={cn(
            'transition-[padding] duration-200',
            collapsed ? 'md:pl-[4.5rem]' : 'md:pl-64',
          )}
        >
          <main
            id="content"
            className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}

/**
 * Logo, menu and the signed-in user. Same content in the sidebar and in the drawer;
 * collapsed shows only icons, with the names as tooltips.
 */
function SidebarContent({
  collapsed,
  onNavigate,
  onToggleCollapsed,
}: {
  collapsed: boolean
  onNavigate?: () => void
  /** Only in the sidebar: the drawer closes instead of collapsing. */
  onToggleCollapsed?: () => void
}) {
  const { user } = useAuth()
  if (!user) return null

  const groups = MENU.map((group) => ({
    ...group,
    items: group.items.filter((item) => hasRole(user, item.roles)),
  })).filter((group) => group.items.length > 0)

  return (
    <>
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center' : 'px-5')}>
        <NavLink to="/" onClick={onNavigate} aria-label="Início">
          {collapsed ? <LogoMark /> : <AppLogo subtitle="Controle de produção" />}
        </NavLink>
      </div>

      <nav
        aria-label="Menu principal"
        className={cn(
          'flex flex-1 flex-col overflow-x-hidden overflow-y-auto py-3',
          collapsed ? 'gap-3 px-3' : 'gap-5 px-3',
        )}
      >
        {groups.map((group, index) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            {collapsed ? (
              index > 0 && <div aria-hidden className="bg-border mx-2 mb-2 h-px" />
            ) : (
              <div className="text-muted-foreground px-3 pb-1 text-[0.7rem] font-medium tracking-wider uppercase">
                {group.label}
              </div>
            )}
            {group.items.map((item) => (
              <MenuLink key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
      </nav>

      {onToggleCollapsed && (
        <div className="shrink-0 px-3 pb-2">
          <CollapseButton collapsed={collapsed} onClick={onToggleCollapsed} />
        </div>
      )}

      <UserCard collapsed={collapsed} />
    </>
  )
}

function CollapseButton({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  const label = collapsed ? 'Expandir menu' : 'Recolher menu'
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={!collapsed}
      className={cn(
        'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground focus-visible:ring-ring/50 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors outline-none focus-visible:ring-3 [&_svg]:size-4 [&_svg]:shrink-0',
        collapsed && 'justify-center px-0',
      )}
    >
      {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
      {!collapsed && <span>Recolher menu</span>}
    </button>
  )
  return collapsed ? <Tooltip label={label}>{button}</Tooltip> : button
}

function MenuLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: MenuItem
  collapsed: boolean
  onNavigate?: () => void
}) {
  const link = (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium before:bg-brand before:absolute before:inset-y-2 before:-left-3 before:w-[3px] before:rounded-r-full [&_svg]:text-brand-text'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
        )
      }
    >
      {item.icon}
      {!collapsed && <span className="flex-1">{item.label}</span>}
      {item.incompleteCount && <IncompleteCount collapsed={collapsed} />}
    </NavLink>
  )
  return collapsed ? <Tooltip label={<MenuTooltipLabel item={item} />}>{link}</Tooltip> : link
}

function MenuTooltipLabel({ item }: { item: MenuItem }) {
  const { data } = useIncompleteLots()
  if (!item.incompleteCount || !data?.total) return item.label
  return `${item.label} (${data.total})`
}

/** Red counter on "Incompletos"; hidden when nothing is stuck. Collapsed: a dot on the icon. */
function IncompleteCount({ collapsed }: { collapsed: boolean }) {
  const { data } = useIncompleteLots()
  if (!data || data.total === 0) return null
  if (collapsed) {
    return (
      <span
        className="ring-sidebar absolute top-1.5 right-2 min-w-4 rounded-full bg-red-600 px-1 text-center text-[0.65rem] leading-4 font-semibold text-white tabular-nums ring-2"
        aria-label={`${data.total} incompletos`}
      >
        {data.total > 99 ? '99+' : data.total}
      </span>
    )
  }
  return (
    <span
      className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-700 tabular-nums dark:text-red-300"
      aria-label={`${data.total} incompletos`}
    >
      {data.total}
    </span>
  )
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

function useSignOut() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return () => {
    signOut()
    navigate('/login', { replace: true })
  }
}

function UserCard({ collapsed }: { collapsed: boolean }) {
  const { user, tenant } = useAuth()
  const handleSignOut = useSignOut()
  if (!user) return null

  const signOutLabel = 'Sair'
  const signOutIcon = <LogOut />
  const details = `${ROLE_LABELS[user.role]}${tenant ? ` · ${tenant}` : ''}`

  if (collapsed) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-1 border-t py-3">
        <Tooltip label={`${user.name} · ${details}`}>
          <span
            tabIndex={0}
            aria-label={`${user.name}, ${details}`}
            className="bg-brand/15 text-brand-text focus-visible:ring-ring/50 mb-1 flex size-9 items-center justify-center rounded-full text-sm font-semibold outline-none focus-visible:ring-3"
          >
            {initials(user.name)}
          </span>
        </Tooltip>
        <ThemeToggle />
        <Tooltip label={signOutLabel}>
          <Button variant="ghost" size="icon-lg" aria-label={signOutLabel} onClick={handleSignOut}>
            {signOutIcon}
          </Button>
        </Tooltip>
      </div>
    )
  }

  return (
    <div className="shrink-0 border-t p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <span
          aria-hidden
          className="bg-brand/15 text-brand-text flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-medium">{user.name}</div>
          <div className="text-muted-foreground truncate text-xs">{details}</div>
        </div>
        <ThemeToggle />
      </div>
      <Button variant="outline" size="lg" className="mt-1 h-10 w-full" onClick={handleSignOut}>
        {signOutIcon}
        {signOutLabel}
      </Button>
    </div>
  )
}

/** Who is signed in, in the phone top bar. */
function QuickUserAction() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <span
      title={`${user.name} · ${ROLE_LABELS[user.role]}`}
      className="bg-brand/15 text-brand-text mr-1 flex size-9 items-center justify-center rounded-full text-sm font-semibold"
    >
      {initials(user.name)}
    </span>
  )
}
