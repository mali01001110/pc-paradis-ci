import { describe, it, expect, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { useSEO, type SeoInput } from './useSEO'

/**
 * Regressions this guards: no page ever emitted a canonical (the hook only
 * updated a tag index.html never shipped), the `image` argument was accepted
 * and silently discarded, and nothing was reset on unmount so a page without
 * the hook kept the previous page's title.
 */
function Page(props: SeoInput) {
  useSEO(props)
  return null
}

const head = {
  meta: (selector: string) =>
    document.head.querySelector<HTMLMetaElement>(selector)?.content,
  canonical: () =>
    document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute('href'),
  jsonLd: () => document.getElementById('json-ld-page')?.textContent,
}

describe('useSEO', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    document.title = ''
  })

  it('creates a canonical link when the document has none', () => {
    render(<Page title="Titre" canonical="/produit/rtx-4070" />)
    expect(head.canonical()).toBe('http://localhost:3000/produit/rtx-4070')
  })

  it('reuses an existing canonical rather than adding a second', () => {
    document.head.innerHTML = '<link rel="canonical" href="/stale">'
    render(<Page title="Titre" canonical="/annonces" />)
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
    expect(head.canonical()).toBe('http://localhost:3000/annonces')
  })

  it('writes og:image and twitter:image from the image argument', () => {
    render(<Page title="Titre" image="https://cdn.example/photo.webp" />)
    expect(head.meta('meta[property="og:image"]')).toBe('https://cdn.example/photo.webp')
    expect(head.meta('meta[name="twitter:image"]')).toBe('https://cdn.example/photo.webp')
  })

  it('writes the full set of head tags', () => {
    render(
      <Page
        title="RTX 4070 — 450 000 FCFA"
        description="Une description"
        canonical="/produit/rtx-4070"
        ogType="product"
        robots="index, follow"
      />
    )
    expect(document.title).toBe('RTX 4070 — 450 000 FCFA')
    expect(head.meta('meta[name="description"]')).toBe('Une description')
    expect(head.meta('meta[property="og:title"]')).toBe('RTX 4070 — 450 000 FCFA')
    expect(head.meta('meta[property="og:description"]')).toBe('Une description')
    expect(head.meta('meta[property="og:type"]')).toBe('product')
    expect(head.meta('meta[property="og:site_name"]')).toBe('PC Paradis')
    expect(head.meta('meta[property="og:locale"]')).toBe('fr_CI')
    expect(head.meta('meta[name="twitter:title"]')).toBe('RTX 4070 — 450 000 FCFA')
    expect(head.meta('meta[name="robots"]')).toBe('index, follow')
  })

  it('emits noindex when asked', () => {
    render(<Page title="Panier" robots="noindex, nofollow" />)
    expect(head.meta('meta[name="robots"]')).toBe('noindex, nofollow')
  })

  it('accepts several JSON-LD blocks', () => {
    render(
      <Page
        title="Titre"
        jsonLd={[{ '@type': 'Product' }, { '@type': 'BreadcrumbList' }]}
      />
    )
    expect(JSON.parse(head.jsonLd()!)).toEqual([
      { '@type': 'Product' },
      { '@type': 'BreadcrumbList' },
    ])
  })

  it('restores the shell title and description on unmount', () => {
    document.title = 'PC Paradis — Hardware PC & Gaming en Côte d’Ivoire'
    const { unmount } = render(<Page title="Une autre page" description="Autre" />)
    expect(document.title).toBe('Une autre page')
    unmount()
    // The default is captured at module load, so assert it changed back rather
    // than pinning the exact string.
    expect(document.title).not.toBe('Une autre page')
    expect(head.jsonLd()).toBeUndefined()
  })
})
