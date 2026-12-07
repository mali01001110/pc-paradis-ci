import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useT } from '@/i18n'
import { headerMenu } from '@/data/headerMenu'
import { cn } from '@/lib/utils'
import { routes } from '@/lib/routes'

interface CategoryMegaMenuProps {
  isMobile?: boolean
}

export default function CategoryMegaMenu({ isMobile = false }: CategoryMegaMenuProps) {
  const { t } = useT()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [mobileExpanded, setMobileExpanded] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isMobile) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenIndex(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isMobile])

  if (isMobile) {
    return (
      <div>
        {headerMenu.map((btn, idx) => (
          <div key={btn.slug} className="border-b border-gray-900/[0.06] dark:border-white/[0.08] last:border-b-0">
            <button
              type="button"
              onClick={() => setMobileExpanded(mobileExpanded === idx ? null : idx)}
              aria-expanded={mobileExpanded === idx}
              className="w-full flex items-center justify-between rounded-lg px-2 py-3 text-sm font-semibold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-300 transition-colors"
            >
              {t(btn.labelKey)}
              {mobileExpanded === idx ? (
                <ChevronDown size={16} className="text-gray-400" />
              ) : (
                <ChevronRight size={16} className="text-gray-400" />
              )}
            </button>
            {mobileExpanded === idx && (
              <div className="pb-3 grid grid-cols-2 gap-1">
                {btn.items.map((item) => (
                  <Link
                    key={item.slug}
                    to={routes.category(item.slug)}
                    onClick={() => setMobileExpanded(null)}
                    className="block py-2.5 px-3 text-sm text-gray-600 dark:text-gray-300 hover:text-primary-700 dark:hover:text-white rounded-xl hover:bg-primary-500/[0.08] dark:hover:bg-white/[0.07] transition-colors"
                  >
                    {t(item.labelKey)}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div ref={containerRef} className="hidden lg:block min-w-0">
      {/* The nav (not each item) is the positioning context, so every dropdown
          opens centred under the whole menu and stays inside the viewport. */}
      <nav className="relative flex items-center gap-0.5 xl:gap-1">
        {headerMenu.map((btn, idx) => (
          <div
            key={btn.slug}
            onMouseEnter={() => setOpenIndex(idx)}
            onMouseLeave={() => setOpenIndex(null)}
          >
            <Link
              to={routes.category(btn.slug)}
              onClick={() => setOpenIndex(null)}
              className={cn(
                // px-1.5 below xl: four families must fit beside the guest
                // buttons at 1024px without overlapping them.
                'flex items-center gap-1 px-1.5 xl:px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                openIndex === idx
                  ? 'text-primary-700 bg-primary-500/10 dark:bg-white/[0.08] dark:text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 hover:bg-gray-900/[0.05] dark:hover:bg-white/[0.08] dark:hover:text-white'
              )}
            >
              {t(btn.labelKey)}
              <ChevronDown
                size={14}
                className={cn('transition-transform', openIndex === idx ? 'rotate-180' : '')}
              />
            </Link>

            {openIndex === idx && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50">
                <div className="glass-panel w-[640px] max-w-[calc(100vw-2rem)] rounded-2xl p-3">
                  <div className="grid grid-cols-3 gap-1">
                    {btn.items.map((item) => (
                      <Link
                        key={item.slug}
                        to={routes.category(item.slug)}
                        onClick={() => setOpenIndex(null)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-gray-700 dark:text-gray-200 hover:text-primary-700 dark:hover:text-white hover:bg-primary-500/[0.08] dark:hover:bg-white/[0.07] transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-300 dark:bg-primary-700 group-hover:bg-primary-500 dark:group-hover:bg-primary-300 transition-colors flex-shrink-0" />
                        {t(item.labelKey)}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </nav>
    </div>
  )
}