import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { RefreshCw, Loader2, CloudOff, CheckCircle, XCircle, AlertTriangle, RotateCcw } from 'lucide-react'
import { adminService } from '@/services/adminService'
import type { ProductReport } from '@/types/admin'
import { REPORT_REASON_LABELS } from '@/types/admin'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { ActionButton } from '@/components/dashboard/ActionButton'
import { FilterTabs } from '@/components/ui/FilterTabs'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { routes } from '@/lib/routes'

const STATUS_VARIANTS: Record<string, BadgeProps['variant']> = {
  OPEN: 'warning',
  REVIEWED: 'success',
  DISMISSED: 'neutral',
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Ouvert',
  REVIEWED: 'Traité',
  DISMISSED: 'Rejeté',
}

const STATUS_TABS = [
  { label: 'Tous', value: '' },
  { label: STATUS_LABELS.OPEN, value: 'OPEN' },
  { label: STATUS_LABELS.REVIEWED, value: 'REVIEWED' },
  { label: STATUS_LABELS.DISMISSED, value: 'DISMISSED' },
]

const REASON_TABS = [
  { label: 'Tous', value: '' },
  { label: 'Fraude', value: 'FRAUD' },
  { label: 'Produit interdit', value: 'PROHIBITED' },
  { label: 'Spam', value: 'SPAM' },
  { label: 'Inapproprié', value: 'INAPPROPRIATE' },
]

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function ReportsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [reasonFilter, setReasonFilter] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-reports', statusFilter, reasonFilter],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (statusFilter) params.status = statusFilter
      if (reasonFilter) params.reason = reasonFilter
      const res = await adminService.getReports(params)
      return res.data
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'REVIEWED' | 'DISMISSED' | 'OPEN' }) => {
      setActionLoading(id)
      return adminService.updateReport(id, status)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
    },
    onSettled: () => setActionLoading(null),
  })

  const reports: ProductReport[] = data?.results ?? []
  const openCount = reports.filter((r) => r.status === 'OPEN').length

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <DashboardHeader
        title="Signalements"
        badge={
          openCount > 0 && (
            <Badge variant="warning" className="font-sans font-semibold tracking-normal">
              {openCount} ouvert{openCount !== 1 ? 's' : ''}
            </Badge>
          )
        }
        description="Traitez les signalements envoyés par les visiteurs."
        actions={
          <button type="button" onClick={() => refetch()} className="btn-secondary py-2 text-sm">
            <RefreshCw size={14} aria-hidden="true" />
            Actualiser
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <FilterTabs label="Filtrer par statut" options={STATUS_TABS} value={statusFilter} onChange={setStatusFilter} />
        <FilterTabs label="Filtrer par motif" options={REASON_TABS} value={reasonFilter} onChange={setReasonFilter} />
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState icon={CloudOff} tone="warning" title="Erreur de chargement." description="Vérifiez votre connexion puis réessayez." />
      ) : reports.length === 0 ? (
        <EmptyState icon={CheckCircle} title="Aucun signalement à traiter." />
      ) : (
        <ul role="list" className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="card p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge variant={STATUS_VARIANTS[r.status] ?? 'neutral'}>{STATUS_LABELS[r.status] ?? r.status}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-300">
                      <AlertTriangle size={12} aria-hidden="true" />
                      {REPORT_REASON_LABELS[r.reason] ?? r.reason}
                    </span>
                    <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{formatDate(r.created_at)}</span>
                  </div>
                  <Link
                    to={routes.product(r.product_slug)}
                    className="font-display font-semibold text-gray-900 hover:text-primary-700 dark:text-white dark:hover:text-primary-300"
                  >
                    {r.product_title}
                  </Link>
                  {r.description && (
                    <p className="mt-1 text-pretty text-sm text-gray-600 dark:text-gray-400">{r.description}</p>
                  )}
                  {r.reporter_email && (
                    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Signalé par : {r.reporter_email}</p>
                  )}
                </div>
                <div className="flex flex-shrink-0 flex-wrap items-center gap-1">
                  {actionLoading === r.id ? (
                    <Loader2 size={14} aria-label="Mise à jour…" className="animate-spin text-gray-500 dark:text-gray-400" />
                  ) : r.status === 'OPEN' ? (
                    <>
                      <ActionButton label="Traiter" icon={CheckCircle} tone="success" onClick={() => updateMutation.mutate({ id: r.id, status: 'REVIEWED' })} />
                      <ActionButton label="Ignorer" icon={XCircle} tone="neutral" onClick={() => updateMutation.mutate({ id: r.id, status: 'DISMISSED' })} />
                    </>
                  ) : (
                    <ActionButton label="Rouvrir" icon={RotateCcw} tone="info" onClick={() => updateMutation.mutate({ id: r.id, status: 'OPEN' })} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
