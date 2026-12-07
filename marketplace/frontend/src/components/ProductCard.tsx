import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Phone } from 'lucide-react'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { Price } from '@/components/ui/Price'
import { MessageCircle } from 'lucide-react'
import type { Product } from '@/types/product'
import { normalizePhone } from '@/lib/phone'
import { productService } from '@/services/productService'
import { ProductImage } from '@/components/ui/ProductImage'
import { cn } from '@/lib/utils'
import { routes } from '@/lib/routes'

const COND_VARIANTS: Record<Product['condition'], BadgeProps['variant']> = {
  NEUF: 'success',
  OCCASION: 'warning',
  RECONDITIONNE: 'info',
  UTILISE: 'neutral',
}

const WA_MESSAGE = (title: string) =>
   `Bonjour, je suis intéressé par votre annonce "${title}" publiée sur PC Paradis.`

interface Props {
  product: Product
  className?: string
  /**
   * Set on the cards above the fold (the first catalogue row). One of them is
   * the LCP element, and lazy-loading it delays the very thing the metric
   * measures.
   */
  priority?: boolean
}

export default function ProductCard({ product, className, priority = false }: Props) {
  const primaryImage = product.images?.find((img) => img.is_primary) ?? product.images?.[0]
  const src = primaryImage?.image ?? product.image
  const phone = product.phone
  const whatsapp = product.whatsapp || product.phone
  const waHref = useMemo(
    () =>
      whatsapp && whatsapp.trim()
        ? `https://wa.me/${normalizePhone(whatsapp).replace('+', '')}?text=${encodeURIComponent(
            WA_MESSAGE(product.title)
          )}`
        : null,
    [whatsapp, product.title]
  )

  return (
    <div className={cn('card card-interactive group overflow-hidden flex flex-col', className)}>
      <Link
        to={routes.product(product.slug)}
        className="block rounded-t-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
      >
        <div className="aspect-[4/3] bg-gray-900/[0.04] dark:bg-white/[0.04] overflow-hidden">
          {src ? (
            <ProductImage
              image={primaryImage}
              src={src}
              alt={primaryImage?.alt_text || product.title}
              // Two cards per row on phones, three from md, four from xl.
              sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 48vw"
              priority={priority}
              fallbackWidth={400}
              fallbackHeight={300}
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-gray-400 dark:text-gray-500 text-sm">Pas de photo</span>
            </div>
          )}
        </div>
        <div className="p-3.5 pb-2.5">
          {product.brand_name && (
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0.5">{product.brand_name}</div>
          )}
          <h3 className="font-semibold text-sm leading-snug text-gray-900 dark:text-white mb-1.5 line-clamp-2 group-hover:text-primary-700 dark:group-hover:text-primary-200 transition-colors">
            {product.title}
          </h3>
          <Price
            value={product.price}
            currency={product.currency}
            fcfa={product.price_fcfa}
            className="text-base text-primary-700 dark:text-primary-300 font-display tabular-nums mb-2"
          />
          <div className="flex items-center justify-between gap-2">
            <Badge variant={COND_VARIANTS[product.condition] ?? 'neutral'} className="flex-shrink-0">
              {product.condition_display ?? product.condition}
            </Badge>
            {product.city && (
              <span className="flex items-center gap-0.5 min-w-0 text-xs text-gray-500 dark:text-gray-400">
                <MapPin size={11} className="flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{product.city}</span>
              </span>
            )}
          </div>
        </div>
      </Link>
      {(phone?.trim() || waHref) && (
        <div className="px-3.5 pb-3.5 mt-auto flex items-center gap-2">
          {phone?.trim() && (
            <a
              href={`tel:${normalizePhone(phone)}`}
              onClick={() => void productService.logContact(product.slug, 'PHONE').catch(() => {})}
              aria-label={`Appeler le vendeur de ${product.title}`}
              title="Appeler"
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2 sm:py-1.5 rounded-xl text-xs font-medium border border-gray-900/10 bg-white/70 text-gray-700 shadow-[inset_0_1px_0_#fff] dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-200 dark:shadow-none hover:border-primary-300 hover:text-primary-700 dark:hover:border-primary-400/40 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Phone size={14} className="sm:w-3 sm:h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Appeler</span>
            </a>
          )}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void productService.logContact(product.slug, 'WHATSAPP').catch(() => {})}
              aria-label={`Contacter le vendeur de ${product.title} sur WhatsApp`}
              title="WhatsApp"
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2 sm:py-1.5 rounded-xl text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/15 dark:bg-green-400/10 dark:text-green-300 dark:ring-green-400/20 hover:bg-green-100 dark:hover:bg-green-400/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
            >
              <MessageCircle size={14} className="sm:w-3 sm:h-3" aria-hidden="true" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
        </div>
      )}
    </div>
  )
}
