import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SELLER_PERKS } from './sellerPerks'

interface SellerBandProps {
  /** A signed-in seller gets shortcuts to their space instead of sign-up. */
  isSeller: boolean
}

export function SellerBand({ isSeller }: SellerBandProps) {
  return (
    <section aria-labelledby="home-sellers-title" className="relative isolate overflow-hidden bg-[#02000f] text-white">
      <div aria-hidden="true" className="home-horizon top-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_55%_at_15%_0%,rgba(124,58,237,0.24),transparent_72%)]"
      />
      {/* Light behind the glass perks panel (right on desktop, below on phones). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40%_45%_at_80%_70%,rgba(124,58,237,0.3),transparent_70%)]"
      />

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-300">Vendeurs</p>
          <h2
            id="home-sellers-title"
            className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-balance sm:text-4xl"
          >
            Vendez votre matériel, gardez 100&#8239;% du prix.
          </h2>
          <p className="mt-4 max-w-lg text-pretty leading-relaxed text-white/70">
            Créez votre espace vendeur et publiez vos annonces gratuitement. Les acheteurs vous
            appellent ou vous écrivent directement sur WhatsApp.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to={isSeller ? '/seller/products/new' : '/auth/register'}
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-[0_14px_34px_-14px_rgba(124,58,237,0.9)] transition-[background-color,transform] duration-200 hover:bg-primary-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#02000f]"
            >
              {isSeller ? 'Publier une annonce' : 'Créer mon espace vendeur'}
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
              />
            </Link>
            <Link
              to={isSeller ? '/seller' : '/auth/login'}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-transparent px-4 text-sm font-semibold text-white/75 transition-colors duration-150 hover:border-white/10 hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
            >
              {isSeller ? 'Mon espace vendeur' : 'J’ai déjà un compte'}
            </Link>
          </div>
        </div>

        <ul role="list" className="glass-night divide-y divide-white/[0.08] rounded-3xl">
          {SELLER_PERKS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 p-5 sm:p-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary-300/20 bg-gradient-to-b from-primary-400/25 to-primary-500/10 text-primary-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display font-semibold">{title}</h3>
                <p className="mt-1 text-pretty text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
