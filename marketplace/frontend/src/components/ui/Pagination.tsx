import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
  className?: string
}

function pageNumbers(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '…')[] = [1]
  if (current > 3) pages.push('…')
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p)
  }
  if (current < total - 2) pages.push('…')
  pages.push(total)
  return pages
}

// Page buttons share the glass language: frosted on hover, the current page
// in solid violet with a lit top edge.
const ARROW =
  'p-2.5 sm:p-2 rounded-xl text-gray-500 transition-colors hover:bg-white/80 hover:text-gray-900 hover:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(46,16,101,0.1)] dark:text-gray-400 dark:hover:bg-white/[0.08] dark:hover:text-white dark:hover:shadow-none disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

export function Pagination({ page, totalPages, onChange, className }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav className={cn('flex flex-wrap items-center justify-center gap-1 sm:gap-1.5', className)} aria-label="Pagination">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className={ARROW}
        aria-label="Page précédente"
      >
        <ChevronLeft size={18} />
      </button>

      {pageNumbers(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`dots-${i}`} className="px-1 sm:px-2 text-gray-400">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'w-10 h-10 sm:w-9 sm:h-9 rounded-xl text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]',
              p === page
                ? 'bg-primary-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_-10px_rgba(124,58,237,0.8)]'
                : 'text-gray-600 hover:bg-white/80 hover:text-gray-900 hover:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(46,16,101,0.1)] dark:text-gray-300 dark:hover:bg-white/[0.08] dark:hover:text-white dark:hover:shadow-none'
            )}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        className={ARROW}
        aria-label="Page suivante"
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  )
}
