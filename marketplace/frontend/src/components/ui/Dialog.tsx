import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

interface DialogContentProps {
  title: string
  description?: string
  children: ReactNode
  className?: string
}

export function DialogContent({ title, description, children, className }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-[#02000f]/60 backdrop-blur-sm animate-[fade-in_150ms_ease-out]" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-[95] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-md',
          'max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain',
          // Opaque, so long forms stay legible; the glass shows in the lit
          // top edge, the outline and the violet lift.
          'rounded-3xl border border-white bg-white p-5 sm:p-6 focus:outline-none animate-[dialog-in_200ms_cubic-bezier(0.22,1,0.36,1)]',
          'shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(46,16,101,0.1),0_32px_64px_-24px_rgba(46,16,101,0.5)]',
          'dark:border-white/[0.1] dark:bg-[#140d26] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_32px_64px_-24px_rgba(0,0,0,0.9)]',
          className
        )}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <DialogPrimitive.Title className="text-lg font-bold tracking-[-0.01em] text-gray-900 dark:text-white font-display text-balance">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            className="p-2 -m-1 rounded-xl text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-900/[0.05] dark:hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Fermer"
          >
            <X size={18} />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
