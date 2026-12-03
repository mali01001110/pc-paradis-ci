import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: ReactNode
  description?: ReactNode
  /** One clear next step (a button or a link). */
  action?: ReactNode
  /** `warning` for errors (amber well), `neutral` for empty lists (violet). */
  tone?: 'neutral' | 'warning'
  /** `h1` when the state is the whole page (a listing that does not exist). */
  titleAs?: 'p' | 'h1'
  className?: string
  'data-testid'?: string
}

const WELL: Record<NonNullable<EmptyStateProps['tone']>, string> = {
  neutral:
    'border-primary-100 from-white to-primary-50 text-primary-600 shadow-[inset_0_1px_0_#fff,0_6px_14px_-8px_rgba(124,58,237,0.45)] dark:border-primary-400/20 dark:from-primary-400/15 dark:to-primary-500/5 dark:text-primary-300 dark:shadow-none',
  warning:
    'border-amber-200 from-white to-amber-50 text-amber-600 shadow-[inset_0_1px_0_#fff] dark:border-amber-400/20 dark:from-amber-400/15 dark:to-amber-500/5 dark:text-amber-300 dark:shadow-none',
}

/** Empty, error and "not found" states: a glass card with an icon well. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = 'neutral',
  titleAs: Title = 'p',
  className,
  'data-testid': testId,
}: EmptyStateProps) {
  return (
    <div data-testid={testId} className={cn('card flex flex-col items-center px-6 py-12 text-center', className)}>
      <span className={cn('grid size-12 place-items-center rounded-2xl border bg-gradient-to-b', WELL[tone])}>
        <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <Title className="mt-4 max-w-md font-display text-lg font-semibold text-gray-900 text-balance dark:text-white">
        {title}
      </Title>
      {description && (
        <div className="mt-1 max-w-md text-sm text-gray-600 text-balance dark:text-gray-400">{description}</div>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
