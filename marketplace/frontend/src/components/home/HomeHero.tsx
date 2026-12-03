import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, X } from 'lucide-react'
import { useNightHeroRef } from '@/hooks/useNightHero'
import { NightSearch } from '@/components/ui/NightSearch'

// Search shortcuts under the field. They only prefill the catalog search:
// nothing here claims they are the most searched terms.
const SUGGESTIONS = ['RTX 4060', 'Ryzen 5', 'DDR5', 'SSD NVMe', 'Écran 144 Hz']

// Secondary actions on the glass stats panel: lighter glass with a bright top
// edge. Focus uses an outline so it never fights the shadows.
const GLASS_BUTTON =
  'group inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.07] px-5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,border-color,transform] duration-200 hover:border-white/30 hover:bg-white/[0.13] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300'

export interface HeroStat {
  label: string
  /** `null` when the figure could not be loaded: shown as a dash. */
  value: string | null
}

interface HomeHeroProps {
  stats: HeroStat[]
  /** Display name for a category slug carried in the URL (`?cat=`). */
  categoryName: (slug: string) => string
  sellerCta: { to: string; label: string }
}

export function HomeHero({ stats, categoryName, sellerCta }: HomeHeroProps) {
  const navigate = useNavigate()
  const nightHeroRef = useNightHeroRef()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  const catParam = searchParams.get('cat') ?? ''
  const queryParam = searchParams.get('q') ?? ''

  // The homepage has no results grid: send the query to the catalog, which
  // reads `q` (and `cat`) from its URL and runs the filtered search.
  const handleSearch = () => {
    const next = new URLSearchParams()
    const trimmed = query.trim()
    if (trimmed) next.set('q', trimmed)
    if (catParam) next.set('cat', catParam)
    const qs = next.toString()
    navigate(qs ? `/products?${qs}` : '/products')
  }

  const removeParam = (key: 'q' | 'cat') => {
    const next = new URLSearchParams(searchParams)
    next.delete(key)
    setSearchParams(next)
    if (key === 'q') setQuery('')
  }

  return (
    // Pulled up under the sticky header (h-16 + 1px border) so the header's
    // night glass sits on the hero, not on the page background.
    <section
      ref={nightHeroRef}
      aria-labelledby="home-hero-title"
      // MainLayout keeps the header in night glass while this band is under it.
      data-night-hero=""
      className="relative isolate -mt-[65px] overflow-hidden bg-[#02000f] pt-[65px] text-white"
    >
      {/* Violet light spilling from the art's floor onto the page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[75%] bg-[radial-gradient(55%_45%_at_50%_28%,rgba(91,33,182,0.32),transparent_72%)]"
      />
      {/* Coloured light under the glass stats panel, for the glass to catch. */}
      <div aria-hidden="true" className="home-hero-lights pointer-events-none absolute inset-0 -z-10" />

      <picture className="home-hero-art">
        {/* Phones: the portrait crop around the emblem. */}
        <source media="(max-width: 639px)" srcSet="/hero-mobile-ca99764fd17b.webp" width={640} height={793} />
        <img
          src="/hero-3c25cae9ba1e.webp"
          alt=""
          aria-hidden="true"
          width={1983}
          height={793}
          className="block h-full w-full object-cover"
        />
      </picture>

      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-6">
        <h1
          id="home-hero-title"
          className="home-rise font-display text-[2.125rem] font-bold leading-[1.04] tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl"
        >
          <span className="block">Le hardware PC &amp; gaming</span>{' '}
          <span className="block text-primary-300">en un seul endroit</span>
        </h1>
        <p className="home-rise mx-auto mt-4 max-w-xl text-balance text-base leading-relaxed text-white/70 [animation-delay:80ms] sm:mt-5 sm:text-lg">
          Achetez et vendez du matériel PC, gaming et informatique en Côte&nbsp;d’Ivoire.
          {/* Phones skip the repeat so the search stays in the first screen:
              the "100 % Gratuit" stat and the seller CTA say it just below. */}
          <span className="hidden sm:inline"> Gratuit pour les vendeurs, sans commission.</span>
        </p>

        <NightSearch
          id="home-search"
          label="Rechercher un produit"
          value={query}
          onChange={setQuery}
          onSubmit={handleSearch}
          className="home-rise mx-auto mt-7 max-w-2xl [animation-delay:160ms] sm:mt-9"
        />

        {/* Filters carried by older `/?q=…&cat=…` links: the search keeps them. */}
        {(catParam || queryParam) && (
          <ul role="list" aria-label="Filtres actifs" className="mt-4 flex flex-wrap justify-center gap-2">
            {queryParam && (
              <li>
                <FilterToken
                  label={`Recherche : « ${queryParam} »`}
                  onRemove={() => removeParam('q')}
                />
              </li>
            )}
            {catParam && (
              <li>
                <FilterToken
                  label={`Catégorie : ${categoryName(catParam)}`}
                  onRemove={() => removeParam('cat')}
                />
              </li>
            )}
          </ul>
        )}

        <div className="home-rise mt-5 flex flex-wrap items-center justify-center gap-2 [animation-delay:240ms]">
          <p id="home-suggestions" className="text-[13px] font-medium text-white/50">
            Essayez
          </p>
          <ul role="list" aria-labelledby="home-suggestions" className="flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((term) => (
              <li key={term}>
                <Link
                  to={`/products?q=${encodeURIComponent(term)}`}
                  className="inline-flex h-9 items-center rounded-full border border-white/10 bg-white/[0.06] px-3.5 text-[13px] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.12] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300 sm:h-8 sm:px-3"
                >
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="home-rise relative mx-auto mt-12 max-w-5xl px-5 pb-12 [animation-delay:320ms] sm:mt-16 sm:px-6 sm:pb-14">
        {/* Glass stats panel. Radii are concentric: 28px = 12px buttons + 16px. */}
        <div className="glass-night flex flex-col gap-5 rounded-[28px] p-4 lg:flex-row lg:items-center lg:justify-between">
          <dl className="grid grid-cols-3 divide-x divide-white/[0.08] pt-2 text-center lg:flex lg:pl-4 lg:pt-0 lg:text-left">
            {stats.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-1 px-2 first:pl-0 last:pr-0 sm:px-6 lg:px-7">
                <dt className="text-pretty text-xs leading-snug text-white/55 sm:text-[13px] lg:whitespace-nowrap">{label}</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums tracking-[-0.01em] text-white sm:text-[1.75rem]">
                  {value ?? (
                    <>
                      <span aria-hidden="true" className="text-white/40">
                        —
                      </span>
                      <span className="sr-only">Indisponible</span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid shrink-0 gap-3 sm:flex sm:justify-center">
            <Link to="/products" className={GLASS_BUTTON}>
              Explorer les annonces
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
              />
            </Link>
            <Link to={sellerCta.to} className={GLASS_BUTTON}>
              {sellerCta.label}
            </Link>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="home-horizon bottom-0" />
    </section>
  )
}

function FilterToken({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-full border border-primary-300/25 bg-primary-500/15 pl-3 pr-1 text-[13px] text-primary-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Retirer le filtre ${label}`}
        className="grid size-6 place-items-center rounded-full text-primary-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </span>
  )
}
