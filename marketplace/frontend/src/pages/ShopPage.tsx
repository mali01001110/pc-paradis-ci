import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { shopService } from '@/services/shopService'
import { productService } from '@/services/productService'
import { Phone, MessageCircle, MapPin, Package, PackageOpen } from 'lucide-react'
import { getErrorMessage } from '@/services/api'
import { normalizePhone } from '@/lib/phone'
import ProductCard from '@/components/ProductCard'
import { PageHero } from '@/components/ui/PageHero'
import { EmptyState } from '@/components/ui/EmptyState'
import { routes } from '@/lib/routes'
import { useSEO } from '@/hooks/useSEO'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

const SKELETON_ON_NIGHT = 'animate-pulse rounded-lg bg-white/10'

export default function ShopPage() {
  const { slug } = useParams<{ slug: string }>()

  const { data: shop, isLoading, error } = useQuery({
    queryKey: ['shop', slug],
    queryFn: () => shopService.getPublicShop(slug!).then((r) => r.data),
    enabled: !!slug,
    retry: false,
  })

  const { data: products } = useQuery({
    queryKey: ['shop-products', slug],
    queryFn: () =>
      productService
        .listProducts({ shop: slug!, ordering: '-created_at' })
        .then((r) => r.data),
    enabled: !!slug,
  })

  // A public shop page had no title, description or canonical of its own and
  // inherited whatever the previous route had set. A shop with nothing
  // published is a thin page, so it is noindex (keyword-map.md §9).
  useSEO({
    title: shop ? `${shop.name} — Boutique sur PC Paradis` : 'Boutique | PC Paradis',
    description: shop
      ? shop.description ||
        `${products?.count ?? shop.product_count} annonces de matériel PC et gaming à ${shop.city}.`
      : undefined,
    canonical: slug ? routes.shop(slug) : undefined,
    robots: shop && (products?.count ?? shop.product_count) > 0 ? 'index, follow' : 'noindex, follow',
    image: shop?.logo ?? null,
  })

  // The night band is already there while the shop loads, so the page does
  // not jump (and the header does not flip) when it arrives.
  if (isLoading) {
    return (
      <PageHero
        eyebrow="Boutique"
        containerClassName="max-w-5xl"
        media={<div aria-hidden="true" className={`size-20 rounded-2xl ${SKELETON_ON_NIGHT}`} />}
        title={
          <>
            <span className="sr-only">Chargement de la boutique…</span>
            <span aria-hidden="true" className={`block h-10 w-64 max-w-full ${SKELETON_ON_NIGHT}`} />
          </>
        }
        description={<span aria-hidden="true" className={`block h-4 w-48 ${SKELETON_ON_NIGHT}`} />}
      />
    )
  }

  if (error) {
    return (
      <PageHero
        eyebrow="Boutique"
        title="Boutique introuvable"
        description={getErrorMessage(error)}
        containerClassName="max-w-5xl"
      >
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to={routes.sellers} className="btn-primary px-6">
            Voir les vendeurs
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.07] px-5 py-2.5 font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:border-white/30 hover:bg-white/[0.13] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
          >
            Retour à l'accueil
          </Link>
        </div>
      </PageHero>
    )
  }

  if (!shop) return null
  const tel = normalizePhone(shop.phone)
  const wa = normalizePhone(shop.whatsapp || shop.phone)
  const shopProducts = products?.results ?? []
  const productCount = products?.count ?? shop.product_count

  return (
    <>
      <PageHero
        eyebrow="Boutique"
        title={shop.name}
        containerClassName="max-w-5xl"
        media={
          <div className="grid size-20 place-items-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-primary-400/25 to-primary-600/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_18px_40px_-18px_rgba(124,58,237,0.8)]">
            {shop.logo ? (
              <img src={shop.logo} alt={shop.name} className="size-full object-cover" />
            ) : (
              <span aria-hidden="true" className="font-display text-3xl font-bold text-primary-200">
                {shop.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        }
        description={
          <>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/70 sm:text-base">
              {shop.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} aria-hidden="true" /> {shop.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Package size={15} aria-hidden="true" /> {productCount} produit{productCount !== 1 ? 's' : ''}
              </span>
            </span>
            {shop.description && (
              <span className="mt-3 block text-sm leading-relaxed text-white/70 sm:text-base">{shop.description}</span>
            )}
          </>
        }
        aside={
          (shop.phone || shop.whatsapp) && (
            <div className="flex flex-wrap gap-3">
              {shop.phone && (
                <a href={`tel:${tel}`} className="btn-primary min-w-36 flex-1 py-3 lg:flex-none">
                  <Phone size={16} aria-hidden="true" />
                  Appeler
                </a>
              )}
              {(shop.whatsapp || shop.phone) && (
                <a
                  href={`https://wa.me/${wa.replace('+', '')}?text=${encodeURIComponent(`Bonjour, je suis intéressé par les produits de ${shop.name} sur PC Paradis.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp min-w-36 flex-1 py-3 lg:flex-none"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          )
        }
      />

      {/* Products */}
      <div className="max-w-5xl mx-auto px-4 pt-6 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Accueil', to: routes.home },
            { label: 'Vendeurs', to: routes.sellers },
            { label: shop.name },
          ]}
        />
      </div>

      <section aria-labelledby="shop-products-title" className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Annonces</p>
            <h2 id="shop-products-title" className="section-title mt-2">
              Produits <span className="text-base font-medium tabular-nums text-gray-500 dark:text-gray-400">({productCount})</span>
            </h2>
          </div>
        </div>
        {!products ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" aria-hidden="true">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card overflow-hidden">
                <div className="aspect-[4/3] animate-pulse bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                <div className="p-3.5 space-y-2">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                </div>
              </div>
            ))}
          </div>
        ) : shopProducts.length === 0 ? (
          <EmptyState icon={PackageOpen} title="Cette boutique n'a pas encore de produits publiés." />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {shopProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
