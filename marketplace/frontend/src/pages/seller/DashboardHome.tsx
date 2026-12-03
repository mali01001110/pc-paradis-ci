import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Package, Eye, Phone, MessageCircle, PlusCircle, CheckCircle, ShoppingBag, Store, ShieldCheck, type LucideIcon } from 'lucide-react'
import { contactService } from '@/services/productService'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { StatCard } from '@/components/ui/StatCard'
import { EmptyState } from '@/components/ui/EmptyState'

const PRIMARY_WELL = 'bg-primary-50 text-primary-700 ring-primary-600/15 dark:bg-primary-400/10 dark:text-primary-300 dark:ring-primary-400/20'

const QUICK_ACTIONS: { to: string; icon: LucideIcon; title: string; text: string; well: string }[] = [
  { to: '/seller/products/new', icon: PlusCircle, title: 'Publier une annonce', text: 'Gratuit, sans commission. Disponible immédiatement.', well: PRIMARY_WELL },
  { to: '/seller/shop', icon: Store, title: 'Modifier ma boutique', text: 'Mettez à jour vos informations et votre logo.', well: PRIMARY_WELL },
  {
    to: '/seller/security',
    icon: ShieldCheck,
    title: 'Sécurité',
    text: "Activez l'authentification à deux facteurs.",
    well: 'bg-green-50 text-green-700 ring-green-600/15 dark:bg-green-400/10 dark:text-green-300 dark:ring-green-400/20',
  },
]

export default function DashboardHome() {
  const { data: stats } = useQuery({
    queryKey: ['contact-stats'],
    queryFn: async () => (await contactService.getStats()).data,
  })

  const totalProducts = stats?.length ?? 0
  const totalViews = (stats ?? []).reduce((acc, s) => acc + (s.views_count ?? 0), 0)
  const totalPhone = (stats ?? []).reduce((acc, s) => acc + (s.phone_contacts ?? 0), 0)
  const totalWhatsapp = (stats ?? []).reduce((acc, s) => acc + (s.whatsapp_contacts ?? 0), 0)
  const totalSold = (stats ?? []).filter((s) => s.status === 'SOLD').length
  const totalActive = (stats ?? []).filter((s) => s.status === 'AVAILABLE').length

  const values: Record<string, string> = {
    products: String(totalProducts),
    views: totalViews.toLocaleString('fr-FR'),
    phone: String(totalPhone),
    whatsapp: String(totalWhatsapp),
    sold: String(totalSold),
    active: String(totalActive),
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
      <DashboardHeader
        title="Vue générale"
        description="Bienvenue sur votre espace vendeur. Publiez vos produits gratuitement."
        actions={
          <Link to="/seller/products/new" className="btn-primary">
            <PlusCircle size={16} aria-hidden="true" />
            Nouvelle annonce
          </Link>
        }
      />

      {/* Stats (spec §36: actifs, vendus, vues, clics téléphone, clics WhatsApp) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-8">
        <StatCard label="En ligne" value={values.active} icon={CheckCircle} tone="green" />
        <StatCard label="Vendus" value={values.sold} icon={ShoppingBag} tone="amber" />
        <StatCard label="Vues totales" value={values.views} icon={Eye} tone="sky" />
        <StatCard label="Appels" value={values.phone} icon={Phone} tone="violet" />
        <StatCard label="WhatsApp" value={values.whatsapp} icon={MessageCircle} tone="emerald" />
        <StatCard label="Total" value={values.products} icon={Package} tone="primary" />
      </div>

      {/* Top products */}
      {stats && stats.length > 0 && (
        <section aria-labelledby="home-top-products" className="card p-4 sm:p-6 mb-8">
          <h2 id="home-top-products" className="font-display font-semibold text-gray-900 dark:text-white mb-4">Performances par produit</h2>
          <ul role="list" className="divide-y divide-gray-900/[0.06] dark:divide-white/[0.08]">
            {stats.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0 sm:gap-4">
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900 dark:text-white">{s.title}</span>
                <div className="flex flex-shrink-0 items-center gap-3 text-xs tabular-nums text-gray-600 dark:text-gray-400 sm:gap-4">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={12} aria-hidden="true" /> {s.views_count}
                    <span className="sr-only">vues</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone size={12} aria-hidden="true" /> {s.phone_contacts}
                    <span className="sr-only">appels</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle size={12} aria-hidden="true" /> {s.whatsapp_contacts}
                    <span className="sr-only">messages WhatsApp</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-8">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, text, well }) => (
          <Link
            key={to}
            to={to}
            className="card card-interactive group p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]"
          >
            <div className={`mb-3 grid size-10 place-items-center rounded-xl ring-1 ring-inset ${well}`}>
              <Icon size={20} aria-hidden="true" />
            </div>
            <h3 className="font-display font-semibold text-gray-900 dark:text-white mb-1">{title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{text}</p>
          </Link>
        ))}
      </div>

      {/* Empty state / getting started */}
      {stats && totalProducts === 0 && (
        <EmptyState
          icon={Package}
          title="Pas encore d'annonces ?"
          description="Publiez votre premier produit et commencez à recevoir des contacts par téléphone ou WhatsApp. C'est 100 % gratuit."
          action={
            <Link to="/seller/products/new" className="btn-primary px-8">
              <PlusCircle size={16} aria-hidden="true" />
              Créer ma première annonce
            </Link>
          }
        />
      )}
    </div>
  )
}
