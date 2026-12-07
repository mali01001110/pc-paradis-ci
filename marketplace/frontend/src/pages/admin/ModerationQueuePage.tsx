import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle, XCircle, EyeOff, RotateCcw, RefreshCw, Loader2, CloudOff, ImageIcon } from 'lucide-react'
import { adminService } from '@/services/adminService'
import type { ModerationProduct } from '@/types/admin'
import { PRODUCT_STATUS_LABELS, type ProductStatus } from '@/types/admin'
import { formatPrice } from '@/services/productService'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { ActionButton } from '@/components/dashboard/ActionButton'
import { StatCard } from '@/components/ui/StatCard'
import { FilterTabs } from '@/components/ui/FilterTabs'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { routes } from '@/lib/routes'

const STATUS_TABS = [
  { label: 'Tous', value: '' },
  { label: 'En attente', value: 'PENDING_REVIEW' },
  { label: 'Rejetés', value: 'REJECTED' },
  { label: 'Masqués', value: 'HIDDEN' },
  { label: 'En ligne', value: 'AVAILABLE' },
] as const

// Same reading as the seller's own list (Mes produits).
const STATUS_VARIANTS: Record<ProductStatus, BadgeProps['variant']> = {
  AVAILABLE: 'success',
  SOLD: 'neutral',
  HIDDEN: 'neutral',
  PENDING_REVIEW: 'warning',
  REJECTED: 'danger',
}

type ModerationAction = 'approve' | 'reject' | 'hide' | 'restore'

export default function ModerationQueuePage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const [moderateLoading, setModerateLoading] = useState<string | null>(null)

  const { data: queueData, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-moderation', statusFilter, page],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (statusFilter) params.status = statusFilter
      const res = await adminService.getModerationQueue(params)
      return res.data
    },
  })

  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => (await adminService.getAdminStats()).data,
  })

  const moderateMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: ModerationAction }) => {
      setModerateLoading(id)
      return adminService.moderateProduct(id, { action })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-moderation'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onSettled: () => setModerateLoading(null),
  })

  const moderate = (id: string, action: ModerationAction) => moderateMutation.mutate({ id, action })
  const totalPages = Math.ceil((queueData?.count ?? 0) / 20)

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <DashboardHeader
        title="Modération produits"
        description="Examinez et modérez les annonces de la marketplace."
        actions={
          <button type="button" onClick={() => refetch()} className="btn-secondary py-2 text-sm">
            <RefreshCw size={14} aria-hidden="true" />
            Actualiser
          </button>
        }
      />

      {/* Stats bar */}
      {statsData && (
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          <StatCard size="sm" label="Total" value={statsData.total_products} tone="primary" />
          <StatCard size="sm" label="En ligne" value={statsData.available} tone="green" />
          <StatCard size="sm" label="En attente" value={statsData.pending_review} tone="amber" />
          <StatCard size="sm" label="Rejetés" value={statsData.rejected} tone="red" />
          <StatCard size="sm" label="Masqués" value={statsData.hidden} tone="gray" />
          <StatCard size="sm" label="Supprimés" value={statsData.deleted} tone="gray" />
        </div>
      )}

      <FilterTabs
        label="Filtrer par statut"
        options={STATUS_TABS}
        value={statusFilter}
        onChange={(value) => {
          setStatusFilter(value)
          setPage(1)
        }}
        className="mb-4"
      />

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState icon={CloudOff} tone="warning" title="Erreur de chargement." description="Vérifiez votre connexion puis réessayez." />
      ) : queueData?.results.length === 0 ? (
        <EmptyState icon={CheckCircle} title="Aucun produit à modérer pour ce filtre." />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="data-table min-w-[36rem]">
              <thead>
                <tr>
                  <th scope="col">Produit</th>
                  <th scope="col" className="hidden md:table-cell">Vendeur</th>
                  <th scope="col">Prix</th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="hidden lg:table-cell">Date</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {queueData?.results.map((p: ModerationProduct) => (
                  <tr key={p.id} className="hover:bg-primary-500/[0.035] dark:hover:bg-white/[0.03]">
                    <td>
                      <div className="flex items-center gap-3">
                        {p.images?.[0]?.image ? (
                          <img
                            src={p.images[0].image}
                            alt=""
                            className="size-10 flex-shrink-0 rounded-lg object-cover ring-1 ring-gray-900/[0.06] dark:ring-white/10"
                          />
                        ) : (
                          <div className="grid size-10 flex-shrink-0 place-items-center rounded-lg bg-gray-900/[0.04] ring-1 ring-inset ring-gray-900/[0.06] dark:bg-white/[0.06] dark:ring-white/10">
                            <ImageIcon size={14} aria-hidden="true" className="text-gray-500 dark:text-gray-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            to={routes.product(p.slug)}
                            className="block truncate font-medium text-gray-900 hover:text-primary-700 dark:text-white dark:hover:text-primary-300"
                          >
                            {p.title}
                          </Link>
                          <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                            {p.category?.name} · {p.brand?.name ?? '—'}
                          </div>
                          {/* Flag only — moderators decide, nothing is
                              rewritten for the seller. */}
                          {p.description_quality?.is_thin && (
                            <div
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300"
                              title={`Description de ${p.description_quality.words} mots (minimum conseillé : ${p.description_quality.minimum_words}).`}
                            >
                              <AlertTriangle size={11} aria-hidden="true" />
                              Description courte ({p.description_quality.words} mots)
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="hidden text-gray-700 dark:text-gray-300 md:table-cell">
                      {p.seller?.business_name || p.seller?.email}
                    </td>
                    <td className="whitespace-nowrap font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatPrice(p.price)} <span className="text-xs font-normal text-gray-500 dark:text-gray-400">FCFA</span>
                    </td>
                    <td>
                      <Badge variant={STATUS_VARIANTS[p.status] ?? 'neutral'}>{PRODUCT_STATUS_LABELS[p.status]}</Badge>
                    </td>
                    <td className="hidden whitespace-nowrap tabular-nums text-gray-500 dark:text-gray-400 lg:table-cell">
                      {new Date(p.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1 xl:flex-nowrap">
                        {moderateLoading === p.id ? (
                          <Loader2 size={14} aria-label="Mise à jour…" className="animate-spin text-gray-500 dark:text-gray-400" />
                        ) : (
                          <>
                            {p.status === 'PENDING_REVIEW' && (
                              <>
                                <ActionButton label="Approuver" icon={CheckCircle} tone="success" onClick={() => moderate(p.id, 'approve')} />
                                <ActionButton label="Rejeter" icon={XCircle} tone="danger" onClick={() => moderate(p.id, 'reject')} />
                                <ActionButton label="Masquer" icon={EyeOff} tone="warning" onClick={() => moderate(p.id, 'hide')} />
                              </>
                            )}
                            {p.status === 'REJECTED' && (
                              <ActionButton label="Réactiver" icon={RotateCcw} tone="info" onClick={() => moderate(p.id, 'restore')} />
                            )}
                            {p.status === 'HIDDEN' && (
                              <ActionButton label="Rétablir" icon={RotateCcw} tone="info" onClick={() => moderate(p.id, 'restore')} />
                            )}
                            {p.status === 'AVAILABLE' && (
                              <ActionButton label="Masquer" icon={EyeOff} tone="warning" onClick={() => moderate(p.id, 'hide')} />
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
                {queueData?.count} produit{queueData?.count !== 1 ? 's' : ''} au total
              </span>
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
