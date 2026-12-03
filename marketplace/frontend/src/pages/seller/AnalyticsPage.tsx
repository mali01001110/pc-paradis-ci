import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Eye, Phone, MessageCircle, Package, CloudOff, BarChart3, X } from 'lucide-react'
import { adminService } from '@/services/adminService'
import { productService } from '@/services/productService'
import type { SellerAnalyticsProduct } from '@/types/admin'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { StatCard } from '@/components/ui/StatCard'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

function DailyViewsChart({ daily }: { daily: { date: string; count: number }[] }) {
  const rows = [...daily].reverse()
  const max = Math.max(1, ...rows.map((d) => d.count))
  if (rows.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">Pas encore de vues enregistrées.</p>
  }
  const total = rows.reduce((sum, d) => sum + d.count, 0)
  return (
    <figure>
      <div
        role="img"
        aria-label={`Vues par jour du ${shortDate(rows[0].date)} au ${shortDate(rows[rows.length - 1].date)} : ${total} au total, ${max} au plus haut.`}
        className="flex h-32 items-end gap-1 border-b border-gray-900/10 dark:border-white/10"
      >
        {rows.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[3px] bg-gradient-to-t from-primary-600 to-primary-400 transition-opacity group-hover:opacity-80"
              style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }}
            />
            <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-white dark:text-gray-900">
              {shortDate(d.date)} : {d.count}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs tabular-nums text-gray-500 dark:text-gray-400">
        <span>{shortDate(rows[0].date)}</span>
        <span>{shortDate(rows[rows.length - 1].date)}</span>
      </figcaption>
    </figure>
  )
}

export default function SellerAnalyticsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['seller-analytics'],
    queryFn: async () => (await adminService.getSellerAnalytics()).data,
  })

  const { data: productDetail } = useQuery({
    queryKey: ['product-analytics', selectedId],
    queryFn: async () => (await productService.getProductAnalytics(selectedId!)).data,
    enabled: !!selectedId,
  })

  const header = (
    <DashboardHeader
      title="Statistiques"
      description="Vues et contacts de vos annonces. Cliquez sur un produit pour voir le détail sur 30 jours."
    />
  )

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
        {header}
        <LoadingState />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
        {header}
        <EmptyState icon={CloudOff} tone="warning" title="Erreur de chargement des statistiques." description="Vérifiez votre connexion puis rechargez la page." />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
      {header}

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Vues totales" value={data.total_views.toLocaleString('fr-FR')} icon={Eye} tone="sky" />
        <StatCard label="Produits" value={data.product_count.toLocaleString('fr-FR')} icon={Package} tone="primary" />
        <StatCard label="Appels reçus" value={data.total_phone_contacts.toLocaleString('fr-FR')} icon={Phone} tone="violet" />
        <StatCard label="Messages WhatsApp" value={data.total_whatsapp_contacts.toLocaleString('fr-FR')} icon={MessageCircle} tone="emerald" />
      </div>

      {/* Product drill-down */}
      {selectedId && productDetail && (
        <section aria-labelledby="analytics-detail" className="card mb-8 p-4 sm:p-6">
          <div className="mb-1 flex items-start justify-between gap-3">
            <h2 id="analytics-detail" className="flex min-w-0 items-center gap-2 font-display font-semibold text-gray-900 dark:text-white">
              <BarChart3 size={16} aria-hidden="true" className="shrink-0 text-primary-600 dark:text-primary-400" />
              <span className="truncate">{productDetail.title}</span>
            </h2>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Fermer le détail"
              className="-m-1.5 rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-900/[0.05] hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="mb-8 text-sm tabular-nums text-gray-500 dark:text-gray-400">
            {productDetail.total_views.toLocaleString('fr-FR')} vues au total · 30 derniers jours
          </p>
          <DailyViewsChart daily={productDetail.daily_views} />
        </section>
      )}

      {/* Per-product table */}
      {data.products.length === 0 ? (
        <EmptyState icon={Package} title="Aucun produit publié pour le moment." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[28rem]">
            <thead>
              <tr>
                <th scope="col">Produit</th>
                <th scope="col" className="text-right">Vues</th>
                <th scope="col" className="text-right">Appels</th>
                <th scope="col" className="text-right">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {data.products.map((p: SellerAnalyticsProduct) => {
                const selected = selectedId === p.product_id
                return (
                  <tr
                    key={p.product_id}
                    onClick={() => setSelectedId(p.product_id)}
                    className={cn(
                      'cursor-pointer',
                      selected ? 'bg-primary-500/[0.07] dark:bg-primary-400/10' : 'hover:bg-primary-500/[0.04] dark:hover:bg-white/[0.03]'
                    )}
                  >
                    <td className="max-w-0 w-full">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedId(p.product_id)}
                        className="block max-w-full truncate rounded text-left font-medium text-gray-900 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-white dark:hover:text-primary-300"
                      >
                        {p.title}
                      </button>
                    </td>
                    <td className="text-right text-gray-700 dark:text-gray-300">{p.total_views}</td>
                    <td className="text-right text-gray-700 dark:text-gray-300">{p.phone_contacts}</td>
                    <td className="text-right text-gray-700 dark:text-gray-300">{p.whatsapp_contacts}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
