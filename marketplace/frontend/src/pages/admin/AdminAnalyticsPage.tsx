import { useQuery } from '@tanstack/react-query'
import { Eye, Package, Users, Store, Tags, Phone, Search, CloudOff, LayoutGrid } from 'lucide-react'
import { adminService } from '@/services/adminService'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { StatCard } from '@/components/ui/StatCard'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'

/** A labelled share bar: the label and its figure, then the bar. */
function ShareBar({ label, detail, value, max, barClassName }: {
  label: string
  detail?: string
  value: number
  max: number
  barClassName: string
}) {
  return (
    <li>
      <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
        <span className="min-w-0 truncate text-gray-700 dark:text-gray-300">
          {label}
          {detail && <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{detail}</span>}
        </span>
        <span className="shrink-0 font-semibold tabular-nums text-gray-900 dark:text-white">{value.toLocaleString('fr-FR')}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-900/[0.06] dark:bg-white/[0.07]">
        <div className={`h-full rounded-full ${barClassName}`} style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </li>
  )
}

export default function AdminAnalyticsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await adminService.getAdminAnalytics()).data,
  })

  const header = (
    <DashboardHeader title="Statistiques de la marketplace" description="Vue d'ensemble de l'activité de la plateforme." />
  )

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        {header}
        <LoadingState />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        {header}
        <EmptyState icon={CloudOff} tone="warning" title="Erreur de chargement des statistiques." description="Vérifiez votre connexion puis rechargez la page." />
      </div>
    )
  }

  const maxCategoryViews = Math.max(1, ...data.by_category.map((c) => c.views))
  const maxSearchCount = Math.max(1, ...data.top_searches.map((s) => s.search_count))

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {header}

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Vues totales" value={data.total_views.toLocaleString('fr-FR')} icon={Eye} tone="sky" />
        <StatCard label="Produits" value={data.total_products.toLocaleString('fr-FR')} icon={Package} tone="primary" />
        <StatCard label="Vendeurs" value={data.total_sellers.toLocaleString('fr-FR')} icon={Users} tone="green" />
        <StatCard label="Boutiques" value={data.total_shops.toLocaleString('fr-FR')} icon={Store} tone="violet" />
        <StatCard label="Catégories" value={data.total_categories.toLocaleString('fr-FR')} icon={Tags} tone="amber" />
        <StatCard label="Contacts reçus" value={data.total_contacts.toLocaleString('fr-FR')} icon={Phone} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <section aria-labelledby="analytics-by-category" className="card p-4 sm:p-6">
          <h2 id="analytics-by-category" className="mb-5 flex items-center gap-2 font-display font-semibold text-gray-900 dark:text-white">
            <LayoutGrid size={16} aria-hidden="true" className="text-primary-600 dark:text-primary-400" />
            Vues par catégorie
          </h2>
          {data.by_category.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Aucune donnée pour le moment.</p>
          ) : (
            <ul role="list" className="space-y-4">
              {data.by_category.slice(0, 10).map((c) => (
                <ShareBar
                  key={c.category__slug}
                  label={c.category__name}
                  detail={`(${c.products} produits)`}
                  value={c.views}
                  max={maxCategoryViews}
                  barClassName="bg-gradient-to-r from-primary-600 to-primary-400"
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="analytics-searches" className="card p-4 sm:p-6">
          <h2 id="analytics-searches" className="mb-5 flex items-center gap-2 font-display font-semibold text-gray-900 dark:text-white">
            <Search size={16} aria-hidden="true" className="text-sky-600 dark:text-sky-400" />
            Recherches populaires
          </h2>
          {data.top_searches.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Aucune recherche enregistrée pour le moment.</p>
          ) : (
            <ul role="list" className="space-y-4">
              {data.top_searches.map((s) => (
                <ShareBar
                  key={s.query}
                  label={s.query}
                  value={s.search_count}
                  max={maxSearchCount}
                  barClassName="bg-gradient-to-r from-sky-600 to-sky-400"
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
