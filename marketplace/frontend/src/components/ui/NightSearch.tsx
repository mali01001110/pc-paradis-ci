import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

interface NightSearchProps {
  id: string
  /** Visually hidden label of the field. */
  label: string
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  className?: string
}

/**
 * The search field of the night bands (homepage hero, catalog header): a
 * white field set in a glass bezel that lights up on focus. Radii are
 * concentric: 22px outside = 16px field + 6px bezel.
 */
export function NightSearch({
  id,
  label,
  value,
  onChange,
  onSubmit,
  placeholder = 'RTX 4070, Ryzen 7, DDR5…',
  className,
}: NightSearchProps) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className={className}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="glass-night rounded-[22px] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_30px_80px_-30px_rgba(124,58,237,0.9)] transition-[border-color,box-shadow] duration-200 focus-within:border-primary-300/60 focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_4px_rgba(167,139,250,0.24),0_30px_80px_-30px_rgba(124,58,237,0.9)]">
        <div className="flex items-center rounded-2xl bg-white p-1.5 pl-4">
          <Search size={20} className="shrink-0 text-gray-400" aria-hidden="true" />
          <input
            id={id}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-gray-900 placeholder:text-gray-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="submit"
            aria-label="Rechercher"
            className={cn(
              'inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-primary-600 px-4 text-sm font-semibold text-white',
              'shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-[background-color,transform] duration-150 hover:bg-primary-700 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 sm:px-6'
            )}
          >
            <Search size={18} className="sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">Rechercher</span>
          </button>
        </div>
      </div>
    </form>
  )
}
