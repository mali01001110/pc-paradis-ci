import { useId, type ReactNode } from 'react'
import { useNightHeroRef } from '@/hooks/useNightHero'
import { cn } from '@/lib/utils'

interface PageHeroProps {
  /** Small uppercase label above the title. */
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** A picture before the text (a shop's logo). */
  media?: ReactNode
  /** Shown beside the text on wide screens, below it on phones (actions). */
  aside?: ReactNode
  /** Extra content under the text: a search field, figures, actions. */
  children?: ReactNode
  /** Max width of the inner column, to line up with the page content. */
  containerClassName?: string
  className?: string
}

/**
 * The dark band at the top of the inner pages, in the homepage hero's style:
 * night background, violet light rising from a neon horizon line, and a
 * faint grid floor. It slides up under the sticky header, which turns to
 * night glass while the band is under it.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  media,
  aside,
  children,
  containerClassName = 'max-w-7xl',
  className,
}: PageHeroProps) {
  const titleId = useId()
  const nightHeroRef = useNightHeroRef()

  return (
    <section
      ref={nightHeroRef}
      data-night-hero=""
      aria-labelledby={titleId}
      // Pulled up under the sticky header (h-16 + 1px border).
      className={cn('relative isolate -mt-[65px] overflow-hidden bg-[#02000f] pt-[65px] text-white', className)}
    >
      <div aria-hidden="true" className="night-lights pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="night-grid pointer-events-none absolute inset-0 -z-10" />

      <div className={cn('relative mx-auto px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12', containerClassName)}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="flex min-w-0 max-w-3xl flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            {media && <div className="shrink-0">{media}</div>}
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-300">{eyebrow}</p>
              )}
              <h1
                id={titleId}
                className={cn(
                  'font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] text-balance sm:text-4xl lg:text-[2.75rem]',
                  eyebrow && 'mt-3'
                )}
              >
                {title}
              </h1>
              {description && (
                <div className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-white/70 sm:mt-4 sm:text-lg">
                  {description}
                </div>
              )}
            </div>
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
        {children}
      </div>

      <div aria-hidden="true" className="home-horizon bottom-0" />
    </section>
  )
}
