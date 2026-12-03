import { useQuery } from '@tanstack/react-query'
import { Phone, MessageCircle, Users, Eye, CloudOff, Inbox } from 'lucide-react'
import { contactService, type ContactEvent, type ContactStat } from '@/services/productService'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function ContactsPage() {
  const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ['contact-stats'],
    queryFn: async () => (await contactService.getStats()).data,
  })

  const { data: events, isLoading: eventsLoading, isError: eventsError } = useQuery({
    queryKey: ['contacts'],
    queryFn: async () => (await contactService.getContacts()).data,
  })

  const header = (
    <DashboardHeader title="Contacts" description="Suivi des contacts reçus sur vos annonces (appels et WhatsApp)." />
  )

  if (statsLoading || eventsLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        {header}
        <LoadingState />
      </div>
    )
  }

  if (statsError || eventsError) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        {header}
        <EmptyState icon={CloudOff} tone="warning" title="Impossible de charger vos contacts." description="Vérifiez votre connexion puis rechargez la page." />
      </div>
    )
  }

  const totalPhone = (stats ?? []).reduce((sum, s) => sum + s.phone_contacts, 0)
  const totalWhatsapp = (stats ?? []).reduce((sum, s) => sum + s.whatsapp_contacts, 0)
  const totalViews = (stats ?? []).reduce((sum, s) => sum + s.views_count, 0)
  const totalContacts = (stats ?? []).reduce((sum, s) => sum + s.total_contacts, 0)

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {header}

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Contacts totaux" value={totalContacts.toLocaleString('fr-FR')} icon={Users} tone="primary" />
        <StatCard label="Appels (téléphone)" value={totalPhone.toLocaleString('fr-FR')} icon={Phone} tone="violet" />
        <StatCard label="Messages WhatsApp" value={totalWhatsapp.toLocaleString('fr-FR')} icon={MessageCircle} tone="emerald" />
        <StatCard label="Vues produits" value={totalViews.toLocaleString('fr-FR')} icon={Eye} tone="sky" />
      </div>

      {/* Per-product stats */}
      {(stats ?? []).length > 0 && (
        <section aria-labelledby="contacts-per-product" className="card mb-8 p-4 sm:p-6">
          <h2 id="contacts-per-product" className="mb-4 font-display font-semibold text-gray-900 dark:text-white">
            Performance par produit
          </h2>
          <ul role="list" className="divide-y divide-gray-900/[0.06] dark:divide-white/[0.08]">
            {stats?.map((s: ContactStat) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-gray-900 dark:text-white">{s.title}</div>
                  <div className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{s.views_count} vues</div>
                </div>
                <div className="flex flex-shrink-0 items-center gap-3 text-sm tabular-nums text-gray-600 dark:text-gray-400 sm:gap-4">
                  <span className="inline-flex items-center gap-1">
                    <Phone size={13} aria-hidden="true" /> {s.phone_contacts}
                    <span className="sr-only">appels</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle size={13} aria-hidden="true" /> {s.whatsapp_contacts}
                    <span className="sr-only">messages WhatsApp</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Contact history */}
      <section aria-labelledby="contacts-history" className="card overflow-hidden">
        <h2 id="contacts-history" className="px-4 pt-4 font-display font-semibold text-gray-900 dark:text-white sm:px-6 sm:pt-6">
          Historique des contacts
        </h2>
        {(events ?? []).length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <Inbox size={28} strokeWidth={1.75} aria-hidden="true" className="text-gray-400 dark:text-gray-500" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Aucun contact pour le moment.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table min-w-[28rem]">
              <thead>
                <tr>
                  <th scope="col" className="sm:pl-6">Produit</th>
                  <th scope="col">Type</th>
                  <th scope="col" className="sm:pr-6">Date</th>
                </tr>
              </thead>
              <tbody>
                {(events ?? []).map((evt: ContactEvent) => (
                  <tr key={evt.id}>
                    <td className="text-gray-900 dark:text-white sm:pl-6">{evt.product_title}</td>
                    <td>
                      <Badge variant={evt.contact_type === 'PHONE' ? 'primary' : 'success'}>
                        {evt.contact_type === 'PHONE' ? <Phone size={11} aria-hidden="true" /> : <MessageCircle size={11} aria-hidden="true" />}
                        {evt.contact_type === 'PHONE' ? 'Appel' : 'WhatsApp'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap tabular-nums text-gray-500 dark:text-gray-400 sm:pr-6">{formatDate(evt.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
