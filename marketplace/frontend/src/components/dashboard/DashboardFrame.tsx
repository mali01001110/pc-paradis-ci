import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, type LucideIcon } from 'lucide-react'
import { Drawer } from '@/components/ui/Drawer'
import { useThemeColor } from '@/hooks/useThemeColor'
import { cn } from '@/lib/utils'

// The night colour of the sidebar and the phone top bar.
const NIGHT = '#02000f'

interface DashboardFrameProps {
  /** The sidebar, in the desktop rail and in the phone drawer. */
  sidebar: ReactNode
  /** Accessible name of the phone drawer. */
  drawerTitle: string
  /** Under the logo ("Espace vendeur", "Administration"). */
  logoLabel: string
  /** One shortcut at the right of the phone top bar. */
  mobileAction?: ReactNode
  children: ReactNode
}

/**
 * Shell of the seller and admin spaces: a night sidebar (a vertical take on
 * the site's night bands), and the content on the site's soft violet light,
 * where the pages' glass cards sit. On phones the sidebar becomes a drawer
 * under a night glass top bar.
 */
export function DashboardFrame({ sidebar, drawerTitle, logoLabel, mobileAction, children }: DashboardFrameProps) {
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  // The phone top bar is night: so is the browser chrome around it.
  useThemeColor(NIGHT)

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  return (
    <div className="relative isolate min-h-screen bg-white dark:bg-[#0f0a1e] lg:flex">
      <div aria-hidden="true" className="site-aurora pointer-events-none fixed inset-0 -z-10" />

      {/* Desktop sidebar */}
      <aside className="night-sidebar hidden w-64 flex-shrink-0 flex-col border-r border-white/[0.06] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto lg:overscroll-contain">
        {sidebar}
      </aside>

      {/* Phone top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#02000f]/85 px-2 text-white backdrop-blur-xl backdrop-saturate-150 sm:px-4">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={drawerOpen}
          className="rounded-xl p-2.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <DashboardLogo label={logoLabel} />
        {/* Keeps the logo centred when there is no shortcut. */}
        {mobileAction ?? <span aria-hidden="true" className="size-10" />}
      </header>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title={drawerTitle} className="night-sidebar text-white">
        {sidebar}
      </Drawer>

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  )
}

/** The site's mark with the space's name under it. */
export function DashboardLogo({ label }: { label: string }) {
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
    >
      <img src="/siteicon.png" alt="" width={32} height={32} className="size-8 rounded-lg" />
      <span className="leading-tight">
        <span className="block whitespace-nowrap font-display text-sm font-bold text-white">
          PC <span className="text-primary-300">Paradis</span>
        </span>
        <span className="block text-[11px] font-medium text-white/50">{label}</span>
      </span>
    </Link>
  )
}

const SIDEBAR_ITEM =
  'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-300'

interface SidebarLinkProps {
  to: string
  icon: LucideIcon
  label: string
  active?: boolean
  tone?: 'default' | 'accent'
}

/** A sidebar entry; the current page is lit glass with a violet icon. */
export function SidebarLink({ to, icon: Icon, label, active = false, tone = 'default' }: SidebarLinkProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        SIDEBAR_ITEM,
        active
          ? 'bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(255,255,255,0.04)]'
          : tone === 'accent'
            ? 'text-primary-200 hover:bg-primary-400/10 hover:text-white'
            : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
      )}
    >
      <Icon
        size={17}
        aria-hidden="true"
        className={cn(
          'shrink-0 transition-colors',
          active ? 'text-primary-300' : tone === 'accent' ? 'text-primary-300' : 'text-white/45 group-hover:text-white/80'
        )}
      />
      {label}
    </Link>
  )
}

/** Sign-out at the foot of the sidebar. */
export function SidebarLogout({ onLogout, icon: Icon }: { onLogout: () => void; icon: LucideIcon }) {
  return (
    <button type="button" onClick={onLogout} className={cn(SIDEBAR_ITEM, 'text-red-300 hover:bg-red-400/10 hover:text-red-200')}>
      <Icon size={17} aria-hidden="true" className="shrink-0" />
      Déconnexion
    </button>
  )
}
