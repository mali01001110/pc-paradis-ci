import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  Package,
  LayoutDashboard,
  PlusCircle,
  User,
  Shield,
  LogOut,
  Store,
  Phone,
  BarChart3,
  Settings,
  ArrowLeft,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Avatar } from '@/components/ui/Avatar'
import { DashboardFrame, DashboardLogo, SidebarLink, SidebarLogout } from '@/components/dashboard/DashboardFrame'

const NAV = [
  { to: '/seller', icon: LayoutDashboard, label: 'Vue générale', end: true },
  { to: '/seller/shop', icon: Store, label: 'Ma boutique' },
  { to: '/seller/products', icon: Package, label: 'Mes produits' },
  { to: '/seller/products/new', icon: PlusCircle, label: 'Ajouter un produit' },
  { to: '/seller/analytics', icon: BarChart3, label: 'Statistiques' },
  { to: '/seller/contacts', icon: Phone, label: 'Contacts' },
  { to: '/seller/profile', icon: User, label: 'Mon profil' },
  { to: '/seller/security', icon: Shield, label: 'Sécurité' },
  { to: '/seller/settings', icon: Settings, label: 'Paramètres' },
]

/** The entry for the current page: the most specific match, so "Ajouter un
 *  produit" alone is lit on /seller/products/new, not "Mes produits" too. */
function activeEntry(pathname: string): string | undefined {
  return NAV.filter((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
  ).sort((a, b) => b.to.length - a.to.length)[0]?.to
}

function SidebarContent({ onLogout }: { onLogout: () => void }) {
  const location = useLocation()
  const { seller } = useAuth()
  const current = activeEntry(location.pathname)
  const name = seller?.business_name || seller?.email || ''
  const photo = seller?.profile?.photo || seller?.profile?.logo || null

  return (
    <>
      {/* Logo (the phone drawer has its close button at the top right). */}
      <div className="px-5 pb-4 pt-5">
        <DashboardLogo label="Espace vendeur" />
      </div>

      {/* Seller info */}
      <div className="px-3">
        <div className="glass-night rounded-2xl p-3">
          <div className="flex items-center gap-3">
            <Avatar src={photo} name={name} size="md" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{name}</div>
              <div className="truncate text-xs text-white/50">{seller?.email}</div>
            </div>
          </div>
          <span
            className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
              seller?.mfa_enabled
                ? 'bg-green-400/10 text-green-300 ring-green-400/25'
                : 'bg-amber-400/10 text-amber-300 ring-amber-400/25'
            }`}
          >
            <span className={`size-1.5 rounded-full ${seller?.mfa_enabled ? 'bg-green-400' : 'bg-amber-400'}`} />
            {seller?.mfa_enabled ? 'MFA activée' : 'MFA non activée'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 p-3" aria-label="Espace vendeur">
        {NAV.map((item) => (
          <SidebarLink key={item.to} to={item.to} icon={item.icon} label={item.label} active={item.to === current} />
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-0.5 border-t border-white/[0.08] p-3">
        {seller?.is_staff && <SidebarLink to="/admin" icon={Shield} label="Administration" tone="accent" />}
        <SidebarLink to="/" icon={ArrowLeft} label="Retour au site" />
        <SidebarLogout onLogout={onLogout} icon={LogOut} />
      </div>
    </>
  )
}

export default function DashboardLayout() {
  const { logoutMutation } = useAuth()

  const handleLogout = () => {
    const refresh = localStorage.getItem('refresh_token')
    if (refresh) logoutMutation.mutate(refresh)
    else window.location.href = '/'
  }

  return (
    <DashboardFrame
      sidebar={<SidebarContent onLogout={handleLogout} />}
      drawerTitle="Navigation espace vendeur"
      logoLabel="Espace vendeur"
      mobileAction={
        <Link
          to="/seller/products/new"
          aria-label="Ajouter un produit"
          className="rounded-xl p-2.5 text-primary-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300"
        >
          <PlusCircle size={20} aria-hidden="true" />
        </Link>
      }
    >
      <Outlet />
    </DashboardFrame>
  )
}
