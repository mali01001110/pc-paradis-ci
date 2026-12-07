import { useState, useEffect, useRef, type TouchEvent } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { ProductImage } from '@/components/ui/ProductImage'
import { cn } from '@/lib/utils'

export interface GalleryImage {
  id: string
  image: string
  /** Per-photo text stored on the listing, when there is one. */
  alt?: string
  srcset?: string
  width?: number
  height?: number
}

interface ImageGalleryProps {
  images: GalleryImage[]
  /** Fallback alt, used for photos with none of their own. */
  alt?: string
  className?: string
}

export function ImageGallery({ images, alt = '', className }: ImageGalleryProps) {
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const prev = () => setActive((a) => (a - 1 + images.length) % images.length)
  const next = () => setActive((a) => (a + 1) % images.length)

  // Horizontal swipe changes photo; a tap or a vertical scroll is left alone.
  const swipeHandlers = {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0]
      touchStart.current = { x: t.clientX, y: t.clientY }
    },
    onTouchEnd: (e: TouchEvent) => {
      const start = touchStart.current
      touchStart.current = null
      if (!start || images.length < 2) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.x
      const dy = t.clientY - start.y
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return
      if (dx < 0) next()
      else prev()
    },
  }

  useEffect(() => {
    if (!lightbox) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowRight') setActive((a) => (a + 1) % images.length)
      if (e.key === 'ArrowLeft') setActive((a) => (a - 1 + images.length) % images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [lightbox, images.length])

  if (images.length === 0) {
    return (
      <div className={cn('aspect-[4/3] rounded-2xl bg-white/70 dark:bg-white/[0.04] ring-1 ring-gray-900/[0.06] shadow-[0_18px_40px_-22px_rgba(76,29,149,0.35)] dark:ring-white/[0.08] dark:shadow-[0_18px_40px_-22px_rgba(0,0,0,0.9)] flex items-center justify-center', className)}>
        <span className="text-gray-400 dark:text-gray-500 text-sm">Pas de photo</span>
      </div>
    )
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Main image */}
      <div
        className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-white/70 dark:bg-white/[0.04] ring-1 ring-gray-900/[0.06] shadow-[0_18px_40px_-22px_rgba(76,29,149,0.35)] dark:ring-white/[0.08] dark:shadow-[0_18px_40px_-22px_rgba(0,0,0,0.9)] touch-pan-y"
        {...swipeHandlers}
      >
        {/* The LCP element of a listing page: eager, high priority, and sized
            so the frame does not reflow when it lands. */}
        <ProductImage
          image={images[active]}
          alt={images[active].alt || alt}
          sizes="(min-width: 1024px) 45vw, 100vw"
          priority={active === 0}
          fallbackWidth={1200}
          fallbackHeight={900}
          className="w-full h-full object-cover cursor-zoom-in"
        />
        <button
          type="button"
          onClick={() => setLightbox(true)}
          aria-label="Agrandir la photo"
          className="absolute inset-0 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
        />
        {images.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 dark:bg-black/60 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-black/80 transition-colors"
              aria-label="Image précédente"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={next}
              className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 dark:bg-black/60 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-black/80 transition-colors"
              aria-label="Image suivante"
            >
              <ChevronRight size={18} />
            </button>
            <span className="absolute bottom-3 right-3 text-xs bg-black/60 text-white px-2 py-0.5 rounded-full">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1 -m-1 scrollbar-none">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setActive(i)}
              className={cn(
                'w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-[border-color,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]',
                i === active
                  ? 'border-primary-500'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
              aria-label={`Image ${i + 1}`}
            >
              <img
                src={img.image}
                srcSet={img.srcset || undefined}
                sizes="64px"
                alt=""
                width={64}
                height={64}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 touch-pan-y"
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
          aria-label={alt || 'Photo'}
          {...swipeHandlers}
        >
          <button
            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                className="absolute left-2 sm:left-4 z-10 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"
                aria-label="Précédent"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                className="absolute right-2 sm:right-4 z-10 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"
                aria-label="Suivant"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
          <img
            src={images[active].image}
            alt={images[active].alt || alt}
            className="max-h-full max-w-full object-contain"
            onClick={(e) => e.stopPropagation()}
            decoding="async"
          />
        </div>
      )}
    </div>
  )
}
