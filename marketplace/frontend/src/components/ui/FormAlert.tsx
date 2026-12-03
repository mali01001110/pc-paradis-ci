import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A message at the top of a form: an error, or a confirmation. */
export function FormAlert({ tone, children, className }: { tone: 'success' | 'error'; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'mb-5 rounded-xl p-3 text-sm ring-1 ring-inset',
        tone === 'error'
          ? 'bg-red-50 text-red-800 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/25'
          : 'bg-green-50 text-green-800 ring-green-600/20 dark:bg-green-400/10 dark:text-green-300 dark:ring-green-400/25',
        className
      )}
    >
      {children}
    </div>
  )
}
