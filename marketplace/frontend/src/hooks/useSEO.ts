import { useEffect } from 'react'

/**
 * Keeps the document head in sync with the current route.
 *
 * The head is rendered server-side first (see `api/render.ts`, fed by
 * `/api/v1/seo/page/`); this hook re-applies the same tags after client-side
 * navigation, where no server render happens. It writes the same tag names, so
 * it overwrites rather than duplicates.
 *
 * Previously this hook only *updated* an existing `link[rel=canonical]`, and
 * index.html shipped none — so no page ever emitted a canonical. It also
 * accepted an `image` it never wrote, leaving every link preview imageless
 * under a `summary_large_image` declaration.
 */
export interface SeoInput {
  title: string
  description?: string
  /** Absolute or root-relative; resolved against the current origin. */
  canonical?: string
  robots?: 'index, follow' | 'noindex, follow' | 'noindex, nofollow'
  ogType?: 'website' | 'product' | 'article'
  image?: string | null
  /** One or more JSON-LD blocks. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null
}

const JSON_LD_ID = 'json-ld-page'

/** The static values index.html ships, restored on unmount so they cannot leak. */
const DEFAULTS = {
  title: typeof document === 'undefined' ? '' : document.title,
  description:
    typeof document === 'undefined'
      ? ''
      : document.head
          .querySelector<HTMLMetaElement>('meta[name="description"]')
          ?.content ?? '',
}

function ensureMeta(kind: 'name' | 'property', key: string): HTMLMetaElement {
  const selector = kind === 'name' ? `meta[name="${key}"]` : `meta[property="${key}"]`
  let meta = document.head.querySelector<HTMLMetaElement>(selector)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(kind, key)
    document.head.appendChild(meta)
  }
  return meta
}

/** Unlike the old version this creates the tag when index.html has none. */
function ensureCanonical(): HTMLLinkElement {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  return link
}

function absolute(url: string): string {
  if (/^https?:\/\//.test(url)) return url
  return `${window.location.origin}${url.startsWith('/') ? url : `/${url}`}`
}

export function useSEO({
  title,
  description,
  canonical,
  robots = 'index, follow',
  ogType = 'website',
  image,
  jsonLd,
}: SeoInput) {
  // jsonLd is usually a fresh object literal at the call site, so it is
  // serialised for the dependency list instead of compared by identity —
  // otherwise the effect re-ran on every render.
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const url = absolute(canonical ?? window.location.pathname)

    document.title = title
    ensureMeta('property', 'og:title').content = title
    ensureMeta('name', 'twitter:title').content = title

    if (description) {
      ensureMeta('name', 'description').content = description
      ensureMeta('property', 'og:description').content = description
      ensureMeta('name', 'twitter:description').content = description
    }

    ensureMeta('property', 'og:type').content = ogType
    ensureMeta('property', 'og:url').content = url
    ensureMeta('property', 'og:site_name').content = 'PC Paradis'
    ensureMeta('property', 'og:locale').content = 'fr_CI'
    ensureMeta('name', 'robots').content = robots
    ensureCanonical().href = url

    if (image) {
      const resolved = absolute(image)
      ensureMeta('property', 'og:image').content = resolved
      ensureMeta('name', 'twitter:image').content = resolved
    }

    if (jsonLdKey) {
      let script = document.getElementById(JSON_LD_ID) as HTMLScriptElement | null
      if (!script) {
        script = document.createElement('script')
        script.type = 'application/ld+json'
        script.id = JSON_LD_ID
        document.head.appendChild(script)
      }
      script.textContent = jsonLdKey
    }

    return () => {
      document.getElementById(JSON_LD_ID)?.remove()
      // Restore the shell's title and description. Without this, navigating to
      // a page that does not call this hook kept the previous page's head.
      document.title = DEFAULTS.title
      if (DEFAULTS.description) {
        ensureMeta('name', 'description').content = DEFAULTS.description
      }
    }
  }, [title, description, canonical, robots, ogType, image, jsonLdKey])
}
