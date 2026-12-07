import { Link } from 'react-router-dom'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { useT } from '@/i18n'
import { normalizePhone } from '@/lib/phone'
import { routes } from '@/lib/routes'

interface SellerCardProps {
  name: string
  city?: string
  whatsapp?: string
  phone?: string
  shopSlug?: string
  className?: string
}

/**
 * Compact seller identity block: avatar/initials, display name, optional city,
 * shop link and WhatsApp CTA. Used on product detail pages (and reusable
 * anywhere a seller needs a compact representation).
 */
export function SellerCard({ name, city, whatsapp, phone, shopSlug, className }: SellerCardProps) {
  const { t } = useT()
  // No guessing: a slug derived from the display name is wrong as soon as the
  // name has an accent or punctuation, and sends visitors to a 404.
  const slug = shopSlug
  const waNumber = (whatsapp || phone) && normalizePhone(whatsapp || phone!)
  const waHref = waNumber
    ? `https://wa.me/${waNumber.replace('+', '')}?text=${encodeURIComponent(
        `Bonjour, je suis intéressé par vos produits sur PC Paradis.`
      )}`
    : null

  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <Avatar name={name} size="md" />
        <div className="min-w-0">
          <div className="font-semibold text-gray-900 dark:text-white truncate">{name}</div>
          {city && (
            <div className="text-xs text-gray-500 dark:text-gray-400">{city}</div>
          )}
          {slug && (
            <Link
              to={routes.shop(slug)}
              className="text-xs text-primary-600 dark:text-primary-400 flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {t('product.viewShop')} <ExternalLink size={11} aria-hidden="true" />
            </Link>
          )}
        </div>
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs font-medium"
            style={{ color: '#128C7E' }}
            aria-label={`${t('product.whatsapp')} — ${name}`}
          >
            <MessageCircle size={18} />
          </a>
        )}
      </div>
    </div>
  )
}
