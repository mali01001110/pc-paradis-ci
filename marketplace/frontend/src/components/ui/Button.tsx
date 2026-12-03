import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  // Same language as .btn-primary / .btn-secondary in index.css: rounded-xl,
  // lit top edges, and only colour, shadow and scale animate.
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
  {
    variants: {
      variant: {
        primary:
          'bg-primary-600 hover:bg-primary-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(46,16,101,0.3),0_10px_24px_-12px_rgba(124,58,237,0.75)]',
        secondary:
          'border border-primary-200 bg-white/80 text-primary-700 shadow-[inset_0_1px_0_#fff,0_1px_2px_rgba(16,24,40,0.05)] hover:border-primary-300 hover:bg-primary-50 dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-primary-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-white/25 dark:hover:bg-white/[0.1]',
        ghost:
          'text-gray-600 dark:text-gray-300 hover:bg-gray-900/[0.05] hover:text-gray-900 dark:hover:bg-white/[0.08] dark:hover:text-white',
        danger:
          'bg-red-600 hover:bg-red-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(127,29,29,0.3),0_10px_24px_-12px_rgba(220,38,38,0.6)]',
      },
      size: {
        sm: 'text-sm px-3 py-1.5',
        md: 'text-sm px-4 py-2.5',
        lg: 'text-base px-6 py-3.5',
        icon: 'p-2',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
)

Button.displayName = 'Button'
