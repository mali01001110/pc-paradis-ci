import { useQuery, useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, Phone, MessageCircle, MapPin, Eye, Package,
  Pencil,
} from 'lucide-react'
import { productService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { useSEO } from '@/hooks/useSEO'
import { useT } from '@/i18n'
import { useToast } from '@/components/ui/Toast'
import { useProductRow } from '@/hooks/useProductRow'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { Price } from '@/components/ui/Price'
import { ImageGallery } from '@/components/ui/ImageGallery'
import { SellerCard } from '@/components/SellerCard'
import { normalizePhone } from '@/lib/phone'
import { ProductRow, ProductRowSlide } from '@/components/ProductRow'
import ProductCard from '@/components/ProductCard'
import { ReportProductDialog } from '@/components/ReportProductDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import type { Product } from '@/types/product'
import { routes } from '@/lib/routes'
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs'

const COND_VARIANTS: Record<Product['condition'], BadgeProps['variant']> = {
  NEUF: 'success',
  OCCASION: 'warning',
  RECONDITIONNE: 'info',
  UTILISE: 'neutral',
}

const SCHEMA_CONDITIONS: Record<Product['condition'], string> = {
  NEUF: 'https://schema.org/NewCondition',
  OCCASION: 'https://schema.org/UsedCondition',
  RECONDITIONNE: 'https://schema.org/RefurbishedCondition',
  UTILISE: 'https://schema.org/UsedCondition',
}

function formatAttrValue(value: unknown, t: (k: string) => string): string {
  if (value === true) return t('product.yes')
  if (value === false) return t('product.no')
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

/** Prices are always advertised in FCFA, so the offer is too (XOF). */
function productSchema(product: Product, images: { image: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    sku: product.slug,
    url: `${window.location.origin}${routes.product(product.slug)}`,
    image: images.map((img) => img.image).filter(Boolean),
    description: product.description || undefined,
    category: product.category_name ?? undefined,
    brand: product.brand_name ? { '@type': 'Brand', name: product.brand_name } : undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'XOF',
      price: String(product.price_fcfa ?? product.price),
      url: `${window.location.origin}${routes.product(product.slug)}`,
      itemCondition: SCHEMA_CONDITIONS[product.condition] ?? 'https://schema.org/UsedCondition',
      availability:
        product.status === 'SOLD' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
    },
  }
}

function breadcrumbSchema(product: Product) {
  const origin = window.location.origin
  const trail: [string, string][] = [['Accueil', routes.home], ['Catégories', routes.categories]]
  if (product.category_slug) {
    trail.push([product.category_name ?? product.category_slug, routes.category(product.category_slug)])
  }
  trail.push([product.title, routes.product(product.slug)])
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${origin}${path}`,
    })),
  }
}

export default function ProductDetailPage() {
  // One parameter now: the category segment is gone from the URL, so there is
  // no decorative slug left to ignore.
  const { productSlug } = useParams<{ productSlug: string }>()
  const slugToUse = productSlug
  const { seller: me } = useAuth()
  const { t } = useT()
  const toast = useToast()

  const { data, isLoading, error } = useQuery({
    queryKey: ['product', slugToUse],
    queryFn: async () => (await productService.getProduct(slugToUse!)).data,
    enabled: !!slugToUse,
    retry: false,
  })

  const contactMutation = useMutation({
    mutationFn: (contactType: 'PHONE' | 'WHATSAPP') =>
      productService.logContact(slugToUse!, contactType),
    onError: () => toast.error(t('product.contactError')),
  })

  const handleWhatsAppClick = () => {
    contactMutation.mutate('WHATSAPP')
    if (data) {
      const waUrl = `https://wa.me/${normalizePhone(data.whatsapp || data.phone).replace('+', '')}?text=${encodeURIComponent(
        `Bonjour, je suis intéressé par votre annonce "${data.title}" publiée sur PC Paradis.`
      )}`
      window.open(waUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const contactCardRef = useRef<HTMLDivElement>(null)

  const product: Product | undefined = data
  const images = product?.images ?? []
  const isSold = product?.status === 'SOLD'

  const priceFcfa = product ? (product.price_fcfa ?? product.price) : undefined
  useSEO({
    title: product
      ? `${product.title} — ${priceFcfa!.toLocaleString('fr-FR')} FCFA | PC Paradis`
      : 'PC Paradis',
    description: product
      ? product.description?.slice(0, 155) ||
        `${product.title} (${product.condition_display}) à ${priceFcfa!.toLocaleString('fr-FR')} FCFA à ${product.city || 'Abidjan'}. Contact direct par téléphone ou WhatsApp.`
      : 'Annonces PC Hardware & Gaming à Abidjan, Côte d’Ivoire.',
    canonical: slugToUse ? routes.product(slugToUse) : undefined,
    ogType: 'product',
    image: images[0]?.image ?? product?.image ?? null,
    jsonLd: product ? [productSchema(product, images), breadcrumbSchema(product)] : null,
  })


  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse text-gray-500 dark:text-gray-400">{t('product.loading')}</div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <EmptyState
          icon={Package}
          titleAs="h1"
          title={t('product.notFound')}
          description={getErrorMessage(error)}
          action={
            <Link to={routes.catalogue} className="btn-primary px-6">
              Voir les annonces
            </Link>
          }
        />
      </div>
    )
  }

  const p: Product = product
  const isOwner = !!me?.id && me.id === p.seller_id
  const crumbs: Crumb[] = [
    { label: 'Accueil', to: routes.home },
    { label: 'Catégories', to: routes.categories },
    ...(p.category_slug
      ? [{ label: p.category_name ?? p.category_slug, to: routes.category(p.category_slug) }]
      : []),
    { label: p.title },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
      <Breadcrumbs items={crumbs} className="mb-3 sm:mb-4" />
      <button
        onClick={() => window.history.back()}
        className="group mb-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 py-1.5 pl-3 pr-4 text-sm font-medium text-gray-700 shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(46,16,101,0.08)] transition-colors hover:text-gray-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:shadow-none dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:mb-6"
      >
        <ArrowLeft
          size={16}
          aria-hidden="true"
          className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5"
        />
        {t('common.back')}
      </button>

      {/* Phones: photos, then price/contact, then description. Desktop: photos
          and description on the left, info column on the right. */}
      <div className="grid grid-cols-1 lg:grid-cols-5 lg:grid-rows-[auto_1fr] gap-6 lg:gap-8">
        {/* Left: Images */}
        <div className="lg:col-span-3 lg:col-start-1 lg:row-start-1">
          <ImageGallery
            images={images.map((img) => ({
              id: img.id,
              image: img.image,
              alt: img.alt_text,
              srcset: img.srcset,
              width: img.width,
              height: img.height,
            }))}
            alt={p.title}
          />
        </div>

        {/* Right: Info + contact */}
        <div className="lg:col-span-2 lg:col-start-4 lg:row-start-1 lg:row-span-2 space-y-5">
          <div>
            {p.brand_name && <p className="eyebrow mb-2">{p.brand_name}</p>}
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-gray-900 dark:text-white font-display leading-tight text-balance mb-3">
              {p.title}
            </h1>
            <div className="flex items-center gap-3 flex-wrap text-sm">
              <Badge variant={COND_VARIANTS[p.condition] ?? 'neutral'}>{p.condition_display}</Badge>
              <span className="flex items-center gap-1 tabular-nums text-gray-500 dark:text-gray-400">
                <Eye size={13} aria-hidden="true" /> {p.views_count} {t('product.views')}
              </span>
              {p.city && (
                <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <MapPin size={13} aria-hidden="true" /> {p.city}{p.commune ? `, ${p.commune}` : ''}
                </span>
              )}
            </div>
          </div>

          {isSold && (
            <div className="rounded-2xl bg-gray-900/[0.05] ring-1 ring-inset ring-gray-900/10 dark:bg-white/[0.06] dark:ring-white/10 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 text-center">
              {t('product.soldBanner')}
            </div>
          )}

          {/* Price + contact */}
          <div ref={contactCardRef} className="card p-5 sm:p-6">
            <h2 className="sr-only">Prix et contact</h2>
            <Price
              value={p.price}
              currency={p.currency}
              fcfa={p.price_fcfa}
              className="text-3xl sm:text-[2rem] tracking-[-0.02em] tabular-nums text-primary-700 dark:text-primary-300 font-display block mb-5"
            />

            {isOwner ? (
              <div className="space-y-3">
                <Link
                  to={`/seller/products/${p.id}/edit`}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Pencil size={16} /> {t('product.editListing')}
                </Link>
                <p className="text-xs text-center text-gray-500 dark:text-gray-400">{t('product.owner')}</p>
              </div>
            ) : isSold ? (
              <p className="text-sm text-center text-gray-500 dark:text-gray-400">{t('product.soldBanner')}</p>
            ) : (
              <div className="space-y-3">
                {p.phone && (
                  <a
                    href={`tel:${normalizePhone(p.phone)}`}
                    onClick={() => contactMutation.mutate('PHONE')}
                    className="btn-primary w-full py-3"
                  >
                    <Phone size={16} aria-hidden="true" /> {t('product.call')} {p.phone}
                  </a>
                )}
                {(p.whatsapp || p.phone) && (
                  <button
                    onClick={handleWhatsAppClick}
                    className="btn-whatsapp w-full py-3"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    {t('product.whatsapp')} {p.whatsapp || p.phone}
                  </button>
                )}
                {!p.phone && !p.whatsapp && (
                  <p className="text-sm text-center text-gray-500 dark:text-gray-400">{t('product.noContact')}</p>
                )}
              </div>
            )}
          </div>

          {/* Dynamic attributes */}
          {p.attributes && p.attributes.length > 0 && (
            <div className="card p-5 sm:p-6">
              <h2 className="font-display font-semibold text-gray-900 dark:text-white mb-3">
                {t('product.characteristics')}
              </h2>
              <dl className="divide-y divide-gray-900/[0.06] text-sm dark:divide-white/[0.06]">
                {p.attributes.map((attr) => (
                  <div key={attr.id} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-gray-600 dark:text-gray-400">{attr.label}</dt>
                    <dd className="text-gray-900 dark:text-white font-medium text-right tabular-nums">
                      {formatAttrValue(attr.value, t)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Seller card */}
          {p.seller_name && (
            <div className="card p-5 sm:p-6">
              <h2 className="font-display font-semibold text-gray-900 dark:text-white mb-3">
                {t('product.seller')}
              </h2>
              <SellerCard
                name={p.shop_name ?? p.seller_name}
                city={p.city}
                whatsapp={p.whatsapp}
                phone={p.phone}
                shopSlug={p.shop_slug ?? undefined}
              />
            </div>
          )}

          {/* Meta */}
          <div className="text-xs text-gray-500 dark:text-gray-400 text-center space-y-3">
            <div>
              {t('product.publishedOn')} {new Date(p.created_at).toLocaleDateString('fr-FR', {
                day: 'numeric', month: 'long', year: 'numeric'
              })}
            </div>
            <div className="flex justify-center">
              <ReportProductDialog productSlug={p.slug} />
            </div>
          </div>
        </div>

        {/* Left, below the photos: model + description */}
        {(p.description || p.model) && (
          <div className="lg:col-span-3 lg:col-start-1 lg:row-start-2">
            <div className="card p-5 sm:p-6">
              {p.model && (
                <div className="mb-5">
                  <h2 className="eyebrow">{t('product.model')}</h2>
                  <div className="text-gray-900 dark:text-white mt-1.5">{p.model}</div>
                </div>
              )}
              {p.description && (
                <div>
                  <h2 className="eyebrow">{t('product.description')}</h2>
                  <p className="text-gray-700 dark:text-gray-300 mt-1.5 text-[15px] leading-relaxed text-pretty whitespace-pre-wrap">
                    {p.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <SimilarProducts categorySlug={p.category_slug} excludeId={p.id} />

      {!isOwner && !isSold && (p.phone || p.whatsapp) && (
        <MobileContactBar
          watchRef={contactCardRef}
          phone={p.phone}
          hasWhatsApp={!!(p.whatsapp || p.phone)}
          onCall={() => contactMutation.mutate('PHONE')}
          onWhatsApp={handleWhatsAppClick}
        />
      )}
    </div>
  )
}

/* Fixed call / WhatsApp bar on phones and tablets, so the seller stays one tap
   away while scrolling photos, description and similar products. It slides in
   once the inline contact card (watchRef) has left the screen. */
function MobileContactBar({
  watchRef,
  phone,
  hasWhatsApp,
  onCall,
  onWhatsApp,
}: {
  watchRef: RefObject<HTMLElement>
  phone?: string
  hasWhatsApp: boolean
  onCall: () => void
  onWhatsApp: () => void
}) {
  const { t } = useT()
  const [cardVisible, setCardVisible] = useState(true)

  useEffect(() => {
    document.body.classList.add('has-mobile-action-bar')
    return () => document.body.classList.remove('has-mobile-action-bar')
  }, [])

  useEffect(() => {
    const el = watchRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setCardVisible(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [watchRef])

  return (
    <div
      className={`lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-gray-900/[0.06] dark:border-white/[0.08] bg-white/80 dark:bg-[#0f0a1e]/80 shadow-[0_-10px_30px_-20px_rgba(46,16,101,0.3)] backdrop-blur-xl backdrop-saturate-150 pb-safe transition-[transform,visibility] duration-200 ${
        cardVisible ? 'translate-y-full invisible' : 'translate-y-0 visible'
      }`}
      data-testid="mobile-contact-bar"
    >
      <div className="max-w-7xl mx-auto flex gap-2 px-4 py-2.5">
        {phone && (
          <a
            href={`tel:${normalizePhone(phone)}`}
            onClick={onCall}
            className="btn-primary flex-1 py-3"
          >
            <Phone size={18} aria-hidden="true" /> {t('product.call')}
          </a>
        )}
        {hasWhatsApp && (
          <button
            type="button"
            onClick={onWhatsApp}
            className="btn-whatsapp flex-1 py-3"
          >
            <MessageCircle size={18} aria-hidden="true" /> {t('product.whatsapp')}
          </button>
        )}
      </div>
    </div>
  )
}

/* Similar products from the same category (hidden when empty). */
function SimilarProducts({ categorySlug, excludeId }: { categorySlug?: string; excludeId?: string }) {
  const { t } = useT()
  const { data, isLoading } = useProductRow({
    category: categorySlug,
    ordering: '-created_at',
    pageSize: 12,
  })

  if (isLoading) return null

  const similar = (data?.results ?? []).filter((prod) => prod.id !== excludeId).slice(0, 10)
  if (similar.length === 0) return null

  return (
    <ProductRow title={t('product.similarProducts')} className="mt-12">
      {similar.map((prod) => (
        <ProductRowSlide key={prod.id}>
          <ProductCard product={prod} />
        </ProductRowSlide>
      ))}
    </ProductRow>
  )
}
