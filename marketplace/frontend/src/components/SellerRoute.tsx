import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

interface SellerRouteProps {
  children: React.ReactNode
}

/**
 * Gate for /seller/*. These routes had no guard at all — DashboardLayout just
 * rendered its Outlet — so an anonymous visitor (or a crawler) got eleven
 * rendered empty-state dashboard pages. They are thin, duplicated and have no
 * business being reachable without a session.
 */
export function SellerRoute({ children }: SellerRouteProps) {
  const { seller, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary-600" />
      </div>
    )
  }

  if (!seller) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
