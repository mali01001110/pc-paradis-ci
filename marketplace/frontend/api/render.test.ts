import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import handler from './render'
import { esc, headTags, inject, noscriptBody, type SeoMeta } from './_seo'

/**
 * The server render is what crawlers and link scrapers actually receive, and it
 * cannot be exercised locally against Vercel — so the contract is pinned here:
 * the head is replaced rather than duplicated, injected values are escaped, and
 * an unreachable API degrades to the plain shell instead of a 5xx.
 */
const SHELL = readFileSync(join(process.cwd(), 'index.html'), 'utf8')

const META: SeoMeta = {
  status: 200,
  location: null,
  title: 'MSI RTX 4070 — 450 000 FCFA | PC Paradis',
  description: 'MSI RTX 4070 (Neuf) à 450 000 FCFA chez TechStore à Abidjan.',
  canonical: 'https://www.pc-paradis.store/produit/msi-rtx-4070',
  robots: 'index, follow',
  og_type: 'product',
  og_image: 'https://cdn.example/photo.webp',
  og_site_name: 'PC Paradis',
  og_locale: 'fr_CI',
  h1: 'MSI RTX 4070',
  paragraphs: ['Neuf — 450 000 FCFA — Abidjan'],
  links: [{ href: '/categorie/gpu', label: 'Cartes graphiques' }],
  jsonld: [{ '@context': 'https://schema.org', '@type': 'Product', name: 'MSI RTX 4070' }],
}

function meta(overrides: Partial<SeoMeta> = {}): SeoMeta {
  return { ...META, ...overrides }
}

function request(path: string) {
  return new Request(`https://www.pc-paradis.store/api/render?path=${encodeURIComponent(path)}`)
}

const originalFetch = globalThis.fetch

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  globalThis.fetch = originalFetch
})

function respondWith(payload: SeoMeta) {
  vi.mocked(globalThis.fetch).mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  )
}

describe('head injection', () => {
  it('replaces the shell head instead of duplicating it', () => {
    const html = inject(SHELL, META)
    expect(html.match(/<title>/g)).toHaveLength(1)
    expect(html.match(/name="description"/g)).toHaveLength(1)
    expect(html.match(/property="og:title"/g)).toHaveLength(1)
    expect(html.match(/property="og:type"/g)).toHaveLength(1)
    expect(html).toContain('<title>MSI RTX 4070 — 450 000 FCFA | PC Paradis</title>')
    expect(html).not.toContain('Hardware PC &amp; Gaming en Côte')
  })

  it('emits the canonical the shell never had', () => {
    expect(inject(SHELL, META)).toContain(
      '<link rel="canonical" href="https://www.pc-paradis.store/produit/msi-rtx-4070">'
    )
  })

  it('emits og:image and twitter:image', () => {
    const html = headTags(META)
    expect(html).toContain('<meta property="og:image" content="https://cdn.example/photo.webp">')
    expect(html).toContain('<meta name="twitter:image" content="https://cdn.example/photo.webp">')
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">')
  })

  it('emits the robots directive', () => {
    expect(headTags(meta({ robots: 'noindex, follow' }))).toContain(
      '<meta name="robots" content="noindex, follow">'
    )
  })

  it('omits tags with no value rather than emitting empty ones', () => {
    const html = headTags(meta({ description: '', og_image: null, canonical: '' }))
    expect(html).not.toContain('name="description"')
    expect(html).not.toContain('og:image')
    expect(html).not.toContain('rel="canonical"')
  })
})

describe('escaping', () => {
  it('escapes attribute and text content', () => {
    expect(esc('Écran 27" <b>& "gamer"')).toBe('Écran 27&quot; &lt;b&gt;&amp; &quot;gamer&quot;')
  })

  it('cannot be broken out of by a hostile listing title', () => {
    const html = inject(
      SHELL,
      meta({ title: '"><script>alert(1)</script>', h1: '<img src=x onerror=alert(1)>' })
    )
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;script&gt;')
  })

  it('cannot be broken out of through JSON-LD', () => {
    const html = headTags(
      meta({ jsonld: [{ '@type': 'Product', name: '</script><script>alert(1)</script>' }] })
    )
    expect(html).not.toContain('</script><script>')
    expect(html).toContain('\\u003c/script\\u003e')
  })
})

describe('no-JS content block', () => {
  it('carries the h1, the copy and real links', () => {
    const block = noscriptBody(META)
    expect(block).toContain('<h1>MSI RTX 4070</h1>')
    expect(block).toContain('<p>Neuf — 450 000 FCFA — Abidjan</p>')
    expect(block).toContain('<a href="/categorie/gpu">Cartes graphiques</a>')
  })

  it('sits inside a noscript so React never has to clear it', () => {
    const html = inject(SHELL, META)
    expect(html).toContain('<noscript>')
    expect(html.indexOf('<noscript>')).toBeLessThan(html.indexOf('<div id="root">'))
  })
})

describe('handler', () => {
  it('serves a page with the metadata status and a cacheable header', async () => {
    respondWith(meta())
    const response = await handler(request('/produit/msi-rtx-4070'))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(response.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(await response.text()).toContain('<title>MSI RTX 4070')
  })

  it('answers unknown paths with a real 404 instead of a 200 blank page', async () => {
    respondWith(meta({ status: 404, title: 'Page introuvable | PC Paradis', robots: 'noindex, follow' }))
    const response = await handler(request('/ceci-nexiste-pas'))

    expect(response.status).toBe(404)
    expect(await response.text()).toContain('Page introuvable')
  })

  it('passes a 410 through for a removed listing', async () => {
    respondWith(meta({ status: 410 }))
    expect((await handler(request('/produit/partie'))).status).toBe(410)
  })

  it('redirects when the metadata asks for one', async () => {
    respondWith(meta({ status: 301, location: '/produit/msi-rtx-4070' }))
    const response = await handler(request('/produit/ancien-slug'))

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe('/produit/msi-rtx-4070')
  })

  it('serves the plain shell when the API is unreachable, never a 5xx', async () => {
    // Render sleeps after 15 minutes of idle; a cold start outlasts the timeout.
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error('timeout'))
    const response = await handler(request('/produit/msi-rtx-4070'))

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('<div id="root">')
  })

  it('marks the degraded response uncacheable so the CDN retries', async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error('timeout'))
    const response = await handler(request('/produit/msi-rtx-4070'))

    expect(response.headers.get('Cache-Control')).toContain('s-maxage=0')
  })

  it('does not call the API for paths that look like a missing asset', async () => {
    const response = await handler(request('/images/absente.png'))
    expect(response.status).toBe(404)
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it('normalises a trailing slash before asking for metadata', async () => {
    respondWith(meta())
    await handler(request('/annonces/'))
    expect(vi.mocked(globalThis.fetch).mock.calls[0][0]).toContain(
      `path=${encodeURIComponent('/annonces')}`
    )
  })

  it('treats the root as /', async () => {
    respondWith(meta())
    await handler(request('/'))
    expect(vi.mocked(globalThis.fetch).mock.calls[0][0]).toContain(
      `path=${encodeURIComponent('/')}`
    )
  })
})

describe('misconfiguration safety', () => {
  it('serves the shell rather than 404ing every page when the rewrite loses the path', async () => {
    // If vercel.json ever stops passing ?path=, the function only sees its own
    // route. Answering 404 sitewide would be worse than today's behaviour.
    const response = await handler(new Request('https://www.pc-paradis.store/api/render'))
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('<div id="root">')
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })
})

describe('hero preload', () => {
  it('keeps the hero preload on the homepage', () => {
    expect(inject(SHELL, META, '/')).toContain('rel="preload" href="/hero-')
  })

  it('drops it everywhere else', () => {
    // ~134 kB fetched at high priority for an image the page never renders.
    const html = inject(SHELL, META, '/produit/msi-rtx-4070')
    expect(html).not.toContain('href="/hero-')
    // The fonts are used on every page and must survive.
    expect(html).toContain('/fonts/inter/Inter-400.woff2')
  })
})
