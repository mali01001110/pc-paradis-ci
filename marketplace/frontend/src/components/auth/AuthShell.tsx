import type { ReactNode } from 'react'
import { useNightHeroRef } from '@/hooks/useNightHero'
import { SELLER_PERKS } from '@/components/home/sellerPerks'
import { cn } from '@/lib/utils'

interface AuthShellProps {
  title: ReactNode
  description?: ReactNode
  /** The form, and anything else that belongs in the card. */
  children: ReactNode
  /** A last line under a divider ("Pas encore de compte ? …"). */
  footer?: ReactNode
  /** The seller pitch beside the form on wide screens (sign-in, sign-up). */
  pitch?: boolean
}

/**
 * Night layout for the sign-in pages: the page is one dark band (the header
 * turns to night glass over it), with the key art and what sellers get on
 * the left on wide screens, and the form on a card that follows the theme:
 * white in the light theme, smoked glass in the dark one.
 */
export function AuthShell({ title, description, children, footer, pitch = false }: AuthShellProps) {
  const nightHeroRef = useNightHeroRef()

  return (
    <section
      ref={nightHeroRef}
      data-night-hero=""
      // Pulled up under the sticky header (h-16 + 1px border).
      className="relative isolate -mt-[65px] overflow-hidden bg-[#02000f] pt-[65px] text-white"
    >
      <div aria-hidden="true" className="night-lights pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="night-grid pointer-events-none absolute inset-0 -z-10" />

      <div
        className={cn(
          'relative mx-auto grid min-h-[calc(100dvh-65px)] items-center px-4 py-10 sm:px-6 sm:py-14',
          pitch ? 'max-w-6xl gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:gap-24' : 'max-w-md'
        )}
      >
        {pitch && <SellerPitch />}

        <div className="mx-auto w-full max-w-md">
          <div
            className={cn(
              'rounded-[28px] border p-6 text-gray-900 sm:p-8',
              'border-white bg-white shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(167,139,250,0.3),0_40px_90px_-30px_rgba(124,58,237,0.7)]',
              'dark:border-white/[0.1] dark:bg-[#140d26]/80 dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_40px_90px_-30px_rgba(0,0,0,0.9)] dark:backdrop-blur-xl'
            )}
          >
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-balance text-gray-900 dark:text-white sm:text-[1.75rem]">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-pretty text-sm text-gray-600 dark:text-gray-400">{description}</p>
            )}
            <div className="mt-6">{children}</div>
            {footer && (
              <div className="mt-6 border-t border-gray-900/[0.06] pt-5 text-center text-sm text-gray-600 dark:border-white/[0.08] dark:text-gray-400">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="home-horizon bottom-0" />
    </section>
  )
}

/** The key art's emblem, with what sellers get on a glass panel over its floor. */
function SellerPitch() {
  return (
    <div className="hidden lg:block">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-300">Espace vendeur</p>
      <h2 className="mt-3 max-w-md font-display text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-balance">
        Vendez votre matériel PC et gaming.
      </h2>
      {/* The emblem alone: the crop stops above the art's wordmark, which
          the header already shows. */}
      <div aria-hidden="true" className="auth-art mt-4 aspect-[640/460] w-[min(100%,22rem)] overflow-hidden">
        <img
          src="/hero-mobile-ca99764fd17b.webp"
          alt=""
          width={640}
          height={793}
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
      <ul role="list" className="glass-night relative -mt-8 max-w-md divide-y divide-white/[0.08] rounded-3xl">
        {SELLER_PERKS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4 p-5">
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
  )
}
