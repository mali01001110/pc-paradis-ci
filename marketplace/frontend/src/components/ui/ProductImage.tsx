import type { ProductImage as ProductImageData } from '@/types/product'
import { cn } from '@/lib/utils'

interface ProductImageProps {
  image?: Pick<ProductImageData, 'image' | 'srcset' | 'alt_text' | 'width' | 'height'> | null
  /** Used when the listing only carries a bare URL (the compact list payload). */
  src?: string | null
  alt: string
  /** Viewport-relative rendered width, e.g. "(min-width: 1280px) 25vw, 50vw". */
  sizes: string
  /** The LCP image of its page: eager, high priority, never lazy. */
  priority?: boolean
  className?: string
  /** Fallback intrinsic box when the image row predates stored dimensions. */
  fallbackWidth?: number
  fallbackHeight?: number
}

/**
 * A product photo at the size the layout actually needs.
 *
 * Every photo used to be served at its stored 1920px regardless of where it
 * appeared, so a catalogue card roughly 300px wide pulled the full-size file.
 * The backend now stores WebP renditions and hands over a ready-made `srcset`;
 * this picks from it. Images uploaded before that have no renditions and fall
 * back to the original, exactly as before.
 *
 * `width`/`height` are always set: without them the grid reflows as each photo
 * lands, which was the layout shift on every listing page.
 */
export function ProductImage({
  image,
  src,
  alt,
  sizes,
  priority = false,
  className,
  fallbackWidth = 800,
  fallbackHeight = 600,
}: ProductImageProps) {
  const url = image?.image ?? src
  if (!url) return null

  const width = image?.width || fallbackWidth
  const height = image?.height || fallbackHeight

  return (
    <img
      src={url}
      srcSet={image?.srcset || undefined}
      sizes={image?.srcset ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      className={cn(className)}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority ? 'sync' : 'async'}
    />
  )
}
