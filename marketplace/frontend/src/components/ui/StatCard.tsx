import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StatTone = 'primary' | 'violet' | 'sky' | 'green' | 'emerald' | 'amber' | 'orange' | 'red' | 'gray'

// Tinted wells: a pale fill and an inset ring of the same hue, so the icon
// reads as lit from inside the glass rather than pasted on it.
const WELL: Record<StatTone, string> = {
  primary: 'text-primary-700 bg-primary-50 ring-primary-600/15 dark:text-primary-300 dark:bg-primary-400/10 dark:ring-primary-400/20',
  violet: 'text-violet-700 bg-violet-50 ring-violet-600/15 dark:text-violet-300 dark:bg-violet-400/10 dark:ring-violet-400/20',
  sky: 'text-sky-700 bg-sky-50 ring-sky-600/15 dark:text-sky-300 dark:bg-sky-400/10 dark:ring-sky-400/20',
  green: 'text-green-700 bg-green-50 ring-green-600/15 dark:text-green-300 dark:bg-green-400/10 dark:ring-green-400/20',
  emerald: 'text-emerald-700 bg-emerald-50 ring-emerald-600/15 dark:text-emerald-300 dark:bg-emerald-400/10 dark:ring-emerald-400/20',
  amber: 'text-amber-700 bg-amber-50 ring-amber-600/15 dark:text-amber-300 dark:bg-amber-400/10 dark:ring-amber-400/20',
  orange: 'text-orange-700 bg-orange-50 ring-orange-600/15 dark:text-orange-300 dark:bg-orange-400/10 dark:ring-orange-400/20',
  red: 'text-red-700 bg-red-50 ring-red-600/15 dark:text-red-300 dark:bg-red-400/10 dark:ring-red-400/20',
  gray: 'text-gray-700 bg-gray-900/[0.04] ring-gray-900/10 dark:text-gray-300 dark:bg-white/[0.06] dark:ring-white/10',
}

// The dot of the compact cards, one step brighter than the well's icon.
const DOT: Record<StatTone, string> = {
  primary: 'bg-primary-500',
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
  green: 'bg-green-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  orange: 'bg-orange-500',
  red: 'bg-red-500',
  gray: 'bg-gray-400',
}

interface StatCardProps {
  label: string
  value: ReactNode
  icon?: LucideIcon
  tone?: StatTone
  /** `sm`: a compact counter (a dot and the label above the value), for rows of six. */
  size?: 'md' | 'sm'
  className?: string
}

/** A key figure on a glass card: what it counts, and how many. */
export function StatCard({ label, value, icon: Icon, tone = 'primary', size = 'md', className }: StatCardProps) {
  if (size === 'sm') {
    return (
      <div className={cn('card px-4 py-3', className)}>
        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
          <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOT[tone])} />
          <span className="truncate">{label}</span>
        </div>
        <div className="mt-1 font-display text-xl font-bold tabular-nums tracking-[-0.01em] text-gray-900 dark:text-white">
          {value}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('card p-4 sm:p-5', className)}>
      {Icon && (
        <div className={cn('mb-4 grid size-10 place-items-center rounded-xl ring-1 ring-inset', WELL[tone])}>
          <Icon size={20} aria-hidden="true" />
        </div>
      )}
      <div className="font-display text-2xl font-bold tabular-nums tracking-[-0.01em] text-gray-900 dark:text-white">
        {value}
      </div>
      <div className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">{label}</div>
    </div>
  )
}
