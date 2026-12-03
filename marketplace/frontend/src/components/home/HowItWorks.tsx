import { Handshake, MessageCircle, Search, ShieldAlert } from 'lucide-react'

const STEPS = [
  {
    icon: Search,
    title: 'Recherchez',
    text: 'Par modèle, marque ou catégorie, puis affinez par prix, état et ville.',
  },
  {
    icon: MessageCircle,
    title: 'Contactez le vendeur',
    text: 'Un appel ou un message WhatsApp depuis l’annonce, sans intermédiaire.',
  },
  {
    icon: Handshake,
    title: 'Concluez en direct',
    text: 'Vous fixez le prix et la remise avec le vendeur. PC Paradis ne prélève rien.',
  },
]

export function HowItWorks() {
  return (
    // No background of its own: it sits on the homepage aurora, shared with
    // the categories above, so the glass cards have colour to pick up.
    <section aria-labelledby="home-steps-title">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
            Comment ça marche
          </p>
          <h2
            id="home-steps-title"
            className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-gray-900 text-balance dark:text-white sm:text-4xl"
          >
            Trouvez, contactez, concluez.
          </h2>
          <p className="mt-3 text-pretty text-gray-600 dark:text-gray-400">
            Ni panier ni paiement en ligne&nbsp;: vous traitez directement avec le vendeur.
          </p>
        </div>

        <ol role="list" className="mt-10 grid gap-4 sm:mt-12 lg:grid-cols-3 lg:gap-6">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            // Phones and small tablets: icon beside the text, to keep the list
            // short. From lg up: three cards with the icon on top.
            <li
              key={title}
              className="glass-card relative flex gap-4 rounded-2xl p-5 sm:p-7 lg:block"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary-100 bg-gradient-to-b from-white to-primary-50 text-primary-600 shadow-[inset_0_1px_0_#fff,0_6px_14px_-8px_rgba(124,58,237,0.45)] dark:border-primary-400/20 dark:from-primary-400/20 dark:to-primary-500/5 dark:text-primary-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </span>
              {/* The list already conveys the order. Centred on the icon's row. */}
              <span
                aria-hidden="true"
                className="absolute right-5 top-8 font-display text-sm font-semibold leading-5 tabular-nums text-gray-300 dark:text-white/25 sm:right-7 sm:top-10"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 pt-2 lg:pt-6">
                <h3 className="pr-8 font-display text-lg font-semibold text-gray-900 dark:text-white lg:pr-0">{title}</h3>
                <p className="mt-1.5 text-pretty text-[15px] leading-relaxed text-gray-600 dark:text-gray-400 lg:mt-2">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="glass-card mt-6 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm text-gray-600 dark:text-gray-400 sm:mt-8 sm:inline-flex sm:items-center">
          <ShieldAlert size={18} aria-hidden="true" className="mt-px shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="text-pretty">
            Une annonce vous semble suspecte&#8239;? Signalez-la depuis sa page&nbsp;: l’équipe de modération
            l’examine.
          </span>
        </p>
      </div>
    </section>
  )
}
