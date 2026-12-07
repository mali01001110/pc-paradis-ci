import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Store, MapPin, Package, CloudOff, ArrowUpRight } from 'lucide-react'
import { shopService } from '@/services/shopService'
import { Avatar } from '@/components/ui/Avatar'
import type { PublicSeller } from '@/types/shop'
import { PageHero } from '@/components/ui/PageHero'
import { EmptyState } from '@/components/ui/EmptyState'
import { routes } from '@/lib/routes'
import { useSEO } from '@/hooks/useSEO'

export default function SellersPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-sellers'],
    queryFn: async () => (await shopService.getPublicSellers()).data,
  })

  const sellers: PublicSeller[] = data?.results ?? []

  useSEO({
    title: 'Vendeurs de matériel PC à Abidjan | PC Paradis',
    description:
      'Découvrez les boutiques de matériel PC et gaming en Côte d’Ivoire et contactez les vendeurs directement.',
    canonical: routes.sellers,
  })

  return (
    <>
      <PageHero
        eyebrow="Boutiques"
        title="Nos vendeurs"
        description={<>Découvrez les boutiques de matériel PC et gaming en Côte&nbsp;d’Ivoire.</>}
        containerClassName="max-w-6xl"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-6">
                <div className="flex items-center gap-4">
                  <div className="size-12 animate-pulse rounded-full bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                  </div>
                </div>
                <div className="mt-6 h-3 w-full animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={CloudOff}
            tone="warning"
            title="Les vendeurs n’ont pas pu être chargés"
            description="Le service ne répond pas pour le moment. Réessayez dans un instant."
          />
        ) : sellers.length === 0 ? (
          <EmptyState icon={Store} title="Aucun vendeur pour le moment." />
        ) : (
          <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {sellers.map((seller) => {
              const name = seller.business_name || `${seller.first_name} ${seller.last_name}`.trim()
              return (
                <li key={seller.id} className="flex">
                  <Link
                    to={seller.shop_slug ? routes.shop(seller.shop_slug) : '#'}
                    className="card card-interactive group flex w-full flex-col p-5 sm:p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar name={name} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display font-semibold text-gray-900 dark:text-white">
                          {name}
                        </div>
                        {seller.city && (
                          <div className="mt-0.5 flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                            <MapPin size={12} aria-hidden="true" className="shrink-0" />
                            <span className="truncate">
                              {seller.city}
                              {seller.commune ? `, ${seller.commune}` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                      <ArrowUpRight
                        size={18}
                        aria-hidden="true"
                        className="shrink-0 -translate-x-1 translate-y-1 text-gray-400 opacity-0 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
                      />
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-900/[0.06] pt-4 text-sm dark:border-white/[0.08]">
                      <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-primary-700 dark:text-primary-300">
                        <Store size={14} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{seller.shop_name || 'Boutique'}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums text-gray-600 dark:text-gray-400">
                        <Package size={14} aria-hidden="true" />
                        {seller.product_count} produit{seller.product_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}