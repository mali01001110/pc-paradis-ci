import { useAuth } from '@/hooks/useAuth'
import { User, Shield, CheckCircle } from 'lucide-react'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { Badge } from '@/components/ui/Badge'

export default function SettingsPage() {
  const { seller } = useAuth()

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl">
      <DashboardHeader title="Paramètres" description="Préférences de votre compte et de la plateforme." />

      <div className="space-y-6">
        {/* Account info */}
        <div className="card p-4 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <User size={18} aria-hidden="true" className="text-primary-600 dark:text-primary-400" />
            <h2 className="font-display font-semibold text-gray-900 dark:text-white">Compte</h2>
          </div>
          <dl className="divide-y divide-gray-900/[0.06] text-sm dark:divide-white/[0.08]">
            <div className="flex justify-between gap-4 py-3 first:pt-0">
              <dt className="text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="min-w-0 truncate text-gray-900 dark:text-white">{seller?.email ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-gray-500 dark:text-gray-400">Boutique</dt>
              <dd className="min-w-0 truncate text-gray-900 dark:text-white">{seller?.business_name ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <dt className="text-gray-500 dark:text-gray-400">Statut</dt>
              <dd className="inline-flex items-center gap-1.5">
                <CheckCircle size={14} aria-hidden="true" className="text-green-600 dark:text-green-400" />
                <span className="text-gray-900 dark:text-white capitalize">{seller?.status?.toLowerCase() ?? '—'}</span>
              </dd>
            </div>
            {seller?.mfa_enabled && (
              <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                <dt className="text-gray-500 dark:text-gray-400">MFA</dt>
                <dd>
                  <Badge variant="success">
                    <Shield size={12} aria-hidden="true" /> Active
                  </Badge>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  )
}
