import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Crumb {
  label: string
  /** Omitted on the last crumb, which is the current page. */
  to?: string
}

/**
 * Visible breadcrumbs.
 *
 * The site emitted BreadcrumbList JSON-LD on listing pages while showing no
 * breadcrumb at all, which both wastes the structured data and leaves category
 * pages with no inbound link from the listings below them. Every crumb is a
 * real `<a href>` so it is crawlable and middle-clickable.
 */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length < 2) return null

  return (
    <nav aria-label="Fil d'Ariane" className={cn('min-w-0', className)}>
      <ol
        role="list"
        className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-gray-500 dark:text-gray-400 sm:text-[13px]"
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className="min-w-0">
                {isLast || !item.to ? (
                  <span aria-current={isLast ? 'page' : undefined} className="text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                ) : (
                  <Link
                    to={item.to}
                    className="rounded transition-colors hover:text-primary-700 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:text-primary-300"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
              {!isLast && (
                <li aria-hidden="true" className="flex items-center text-gray-400 dark:text-gray-600">
                  <ChevronRight size={13} />
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
