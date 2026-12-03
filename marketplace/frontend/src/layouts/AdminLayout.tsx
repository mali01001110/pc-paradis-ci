import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Package, Users, AlertTriangle, BarChart3, ArrowLeft, LogOut, Shield } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { authService, clearTokens } from '@/services/api'
import { Avatar } from '@/components/ui/Avatar'
import { DashboardFrame, DashboardLogo, SidebarLink, SidebarLogout } from '@/components/dashboard/DashboardFrame'

const ADMIN_NAV = [
  { to: '/admin/products', icon: Package, label: 'Modération produits' },
  { to: '/admin/sellers', icon: Users, label: 'Vendeurs' },
  { to: '/admin/reports', icon: AlertTriangle, label: 'Signalements' },
  { to: '/admin/analytics', icon: BarChart3, label: 'Statistiques' },
]

function SidebarContent({ onLogout }: { onLogout: () => void }) {
  const location = useLocation()
  const { seller } = useAuth()
  const name = seller?.business_name || seller?.email || ''

  return (
    <>
      <div className="px-5 pb-4 pt-5">
        <DashboardLogo label="Administration" />
      </div>

      {/* Admin info */}
      <div className="px-3">
        <div className="glass-night rounded-2xl p-3">
          <div className="flex items-center gap-3">
            <Avatar name={name} size="md" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{name}</div>
              <div className="truncate text-xs text-white/50">{seller?.email}</div>
            </div>
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary-400/15 px-2 py-0.5 text-xs font-medium text-primary-200 ring-1 ring-inset ring-primary-400/30">
            <Shield size={11} aria-hidden="true" />
            Administrateur
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 p-3" aria-label="Administration">
        {ADMIN_NAV.map((item) => (
          <SidebarLink
            key={item.to}
            to={item.to}
            icon={item.icon}
            label={item.label}
            active={location.pathname.startsWith(item.to)}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-0.5 border-t border-white/[0.08] p-3">
        <SidebarLink to="/seller" icon={ArrowLeft} label="Espace vendeur" />
        <SidebarLogout onLogout={onLogout} icon={LogOut} />
      </div>
    </>
  )
}

export default function AdminLayout() {
  const navigate = useNavigate()

  const logoutMutation = useMutation({
    mutationFn: (refresh: string) => authService.logout(refresh),
    onSettled: () => {
      clearTokens()
      navigate('/')
    },
  })

  const handleLogout = () => {
    const refresh = localStorage.getItem('refresh_token')
    if (refresh) logoutMutation.mutate(refresh)
    else navigate('/')
  }

  return (
    <DashboardFrame
      sidebar={<SidebarContent onLogout={handleLogout} />}
      drawerTitle="Navigation administration"
      logoLabel="Administration"
    >
      <Outlet />
    </DashboardFrame>
  )
}
