import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-[inset_0_1px_2px_rgba(16,24,40,0.05)] placeholder:text-gray-400 focus:outline-none focus:ring-4 transition-[border-color,box-shadow] duration-200 dark:bg-white/[0.05] dark:text-white dark:placeholder:text-gray-500',
        error
          ? 'border-red-400 dark:border-red-500/60 focus:border-red-500 focus:ring-red-500/15'
          : 'border-gray-300 dark:border-white/[0.12] focus:border-primary-500 focus:ring-primary-500/15 dark:focus:border-primary-400 dark:focus:ring-primary-400/20',
        className
      )}
      {...props}
    />
  )
)

Textarea.displayName = 'Textarea'
