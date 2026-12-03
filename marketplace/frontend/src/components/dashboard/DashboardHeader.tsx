import type { ReactNode } from 'react'

interface DashboardHeaderProps {
  title: ReactNode
  description?: ReactNode
  /** Beside the title, inside the heading (a count badge). */
  badge?: ReactNode
  /** The page's main actions, on the right (under the title on phones). */
  actions?: ReactNode
}

/** The title block every seller and admin page opens with. */
export function DashboardHeader({ title, description, badge, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mb-8">
      <div className="min-w-0">
        <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-2xl font-bold tracking-[-0.02em] text-balance text-gray-900 dark:text-white sm:text-[1.75rem]">
          {title}
          {badge}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-pretty text-sm text-gray-600 dark:text-gray-400">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
