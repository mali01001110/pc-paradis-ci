import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Loader2, CloudOff, UserX, Ban, RotateCcw, Search } from 'lucide-react'
import { adminService } from '@/services/adminService'
import type { SellerListItem } from '@/types/admin'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { ActionButton } from '@/components/dashboard/ActionButton'
import { FilterTabs } from '@/components/ui/FilterTabs'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'

const STATUS_VARIANTS: Record<string, BadgeProps['variant']> = {
  ACTIVE: 'success',
  PENDING: 'info',
  SUSPENDED: 'warning',
  BANNED: 'danger',
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  SUSPENDED: 'Suspendu',
  BANNED: 'Banni',
}

const STATUS_TABS = [
  { label: 'Tous', value: '' },
  ...['ACTIVE', 'PENDING', 'SUSPENDED', 'BANNED'].map((value) => ({ label: STATUS_LABELS[value], value })),
]

export default function SellersManagementPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-sellers', statusFilter, search],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const res = await adminService.getSellers(params)
      return res.data
    },
  })

  const moderateMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'suspend' | 'ban' | 'unsuspend' }) => {
      setActionLoading(id)
      return adminService.moderateSeller(id, { action })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sellers'] })
    },
    onSettled: () => setActionLoading(null),
  })

  const sellers: SellerListItem[] = data?.results ?? []

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <DashboardHeader
        title="Gestion des vendeurs"
        description="Suspendez, bannissez ou réactivez les comptes vendeurs."
        actions={
          <button type="button" onClick={() => refetch()} className="btn-secondary py-2 text-sm">
            <RefreshCw size={14} aria-hidden="true" />
            Actualiser
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="sellers-search" className="sr-only">
            Rechercher un vendeur
          </label>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
          <input
            id="sellers-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par email, nom, boutique…"
            className="input-field pl-10 pr-4"
          />
        </div>
        <FilterTabs label="Filtrer par statut" options={STATUS_TABS} value={statusFilter} onChange={setStatusFilter} />
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState icon={CloudOff} tone="warning" title="Erreur de chargement." description="Vérifiez votre connexion puis réessayez." />
      ) : sellers.length === 0 ? (
        <EmptyState icon={UserX} title="Aucun vendeur trouvé." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[36rem]">
            <thead>
              <tr>
                <th scope="col">Vendeur</th>
                <th scope="col" className="hidden md:table-cell">Localisation</th>
                <th scope="col" className="text-right">Produits</th>
                <th scope="col">Statut</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((s) => (
                <tr key={s.id} className="hover:bg-primary-500/[0.035] dark:hover:bg-white/[0.03]">
                  <td>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {s.business_name || `${s.first_name} ${s.last_name}`.trim()}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{s.email}</div>
                  </td>
                  <td className="hidden text-gray-600 dark:text-gray-400 md:table-cell">
                    {[s.commune, s.city].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="text-right tabular-nums text-gray-700 dark:text-gray-300">{s.product_count}</td>
                  <td>
                    <Badge variant={STATUS_VARIANTS[s.status] ?? 'neutral'}>{STATUS_LABELS[s.status] ?? s.status}</Badge>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      {actionLoading === s.id ? (
                        <Loader2 size={14} aria-label="Mise à jour…" className="animate-spin text-gray-500 dark:text-gray-400" />
                      ) : (
                        <>
                          {(s.status === 'ACTIVE' || s.status === 'PENDING') && (
                            <ActionButton label="Suspendre" icon={UserX} tone="warning" onClick={() => moderateMutation.mutate({ id: s.id, action: 'suspend' })} />
                          )}
                          {(s.status === 'ACTIVE' || s.status === 'PENDING' || s.status === 'SUSPENDED') && (
                            <ActionButton label="Bannir" icon={Ban} tone="danger" onClick={() => moderateMutation.mutate({ id: s.id, action: 'ban' })} />
                          )}
                          {(s.status === 'SUSPENDED' || s.status === 'BANNED') && (
                            <ActionButton label="Réactiver" icon={RotateCcw} tone="info" onClick={() => moderateMutation.mutate({ id: s.id, action: 'unsuspend' })} />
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
      )}
    </div>
  )
}
