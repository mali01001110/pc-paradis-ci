import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

/** "Chargement…" with a spinner, announced politely to screen readers. */
export function LoadingState({ label = 'Chargement…', className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      className={cn('flex items-center justify-center gap-2.5 py-20 text-sm text-gray-500 dark:text-gray-400', className)}
    >
      <Loader2 size={18} aria-hidden="true" className="animate-spin text-primary-500 motion-reduce:animate-none" />
      {label}
    </div>
  )
}
