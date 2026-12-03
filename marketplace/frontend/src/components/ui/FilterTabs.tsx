import { cn } from '@/lib/utils'

export interface FilterTabOption<T extends string> {
  label: string
  value: T
}

interface FilterTabsProps<T extends string> {
  /** What the buttons filter, for screen readers ("Filtrer par statut"). */
  label: string
  options: readonly FilterTabOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/**
 * A segmented control on frosted glass: the chosen filter is a lifted white
 * tile. Toggle buttons (aria-pressed), so each keeps its plain button name.
 * Scrolls sideways rather than wrapping when there is no room.
 */
export function FilterTabs<T extends string>({ label, options, value, onChange, className }: FilterTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-gray-900/[0.07] bg-gray-900/[0.035] p-1 scrollbar-none',
        'shadow-[inset_0_1px_2px_rgba(16,24,40,0.05)] dark:border-white/[0.08] dark:bg-white/[0.04] dark:shadow-none',
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
              active
                ? 'bg-white text-gray-900 shadow-[0_1px_2px_rgba(16,24,40,0.08),0_0_0_1px_rgba(46,16,101,0.07)] dark:bg-white/[0.12] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
