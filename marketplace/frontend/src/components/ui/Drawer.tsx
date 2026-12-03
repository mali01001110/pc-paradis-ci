import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Accessible name of the panel (visually hidden). */
  title: string
  children: ReactNode
  className?: string
}

/**
 * Left-side slide-in panel for navigation on small screens. Built on the Radix
 * dialog: focus is trapped, Escape and the backdrop close it, and the page
 * behind does not scroll.
 */
export function Drawer({ open, onOpenChange, title, children, className }: DrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-[#02000f]/55 backdrop-blur-sm animate-[fade-in_150ms_ease-out]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            'fixed inset-y-0 left-0 z-[85] w-[min(18rem,85vw)] flex flex-col overflow-y-auto overscroll-contain',
            'shadow-2xl focus:outline-none animate-[drawer-in_200ms_ease-out] pb-safe',
            className
          )}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close
            className="absolute right-3 top-3 z-10 p-2 rounded-xl text-current opacity-60 transition-[opacity,background-color] hover:bg-gray-500/15 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </DialogPrimitive.Close>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
