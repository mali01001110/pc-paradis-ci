import { useEffect } from 'react'

/**
 * Paints the browser chrome on phones (`<meta name="theme-color">`) with
 * `color` while it is set, then gives back the page's own values (one per
 * colour scheme, see index.html).
 */
export function useThemeColor(color: string | null) {
  useEffect(() => {
    if (!color) return
    const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))
    const previous = metas.map((meta) => meta.content)
    metas.forEach((meta) => {
      meta.content = color
    })
    return () => {
      metas.forEach((meta, i) => {
        meta.content = previous[i]
      })
    }
  }, [color])
}
