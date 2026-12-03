import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ActionTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral'

// Text tones that keep 4.5:1 on white and on the night glass at 12px.
const TONES: Record<ActionTone, string> = {
  success: 'text-green-700 hover:bg-green-50 hover:ring-green-600/20 dark:text-green-300 dark:hover:bg-green-400/10 dark:hover:ring-green-400/25',
  danger: 'text-red-700 hover:bg-red-50 hover:ring-red-600/20 dark:text-red-300 dark:hover:bg-red-400/10 dark:hover:ring-red-400/25',
  warning: 'text-amber-700 hover:bg-amber-50 hover:ring-amber-600/20 dark:text-amber-300 dark:hover:bg-amber-400/10 dark:hover:ring-amber-400/25',
  info: 'text-sky-700 hover:bg-sky-50 hover:ring-sky-600/20 dark:text-sky-300 dark:hover:bg-sky-400/10 dark:hover:ring-sky-400/25',
  neutral: 'text-gray-600 hover:bg-gray-900/[0.04] hover:ring-gray-900/10 dark:text-gray-300 dark:hover:bg-white/[0.06] dark:hover:ring-white/10',
}

interface ActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string
  icon: LucideIcon
  tone: ActionTone
}

/** A row action in the moderation tables: a tinted word that lights up on hover. */
export function ActionButton({ label, icon: Icon, tone, className, type = 'button', ...props }: ActionButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 ring-inset ring-transparent transition-[background-color,box-shadow,color] duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50',
        TONES[tone],
        className
      )}
      {...props}
    >
      <Icon size={13} aria-hidden="true" />
      {label}
    </button>
  )
}
