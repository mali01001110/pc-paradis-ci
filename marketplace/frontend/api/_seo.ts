/**
 * Server-side head injection for the SPA.
 *
 * The site is a client-rendered Vite app, so before this existed every URL
 * answered with the same 1908-byte shell: one static title, no canonical, no
 * content and HTTP 200 even for paths that do not exist. Anything that does not
 * execute JavaScript — Googlebot's first pass, Bing, and the WhatsApp and
 * Facebook scrapers that every shared listing goes through — saw a single page.
 *
 * `render.ts` asks Django what a path should answer with
 * (`/api/v1/seo/page/`), injects it into the built index.html and returns the
 * real status code. React then mounts over it as usual.
 *
 * Django owns every value here. This module only escapes and formats.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export interface SeoLink {
  href: string
  label: string
}

export interface SeoMeta {
  status: number
  location: string | null
  title: string
  description: string
  canonical: string
  robots: string
  og_type: string
  og_image: string | null
  og_site_name: string
  og_locale: string
  h1: string
  paragraphs: string[]
  links: SeoLink[]
  jsonld: Record<string, unknown>[]
}

/** Origin of the Django API. Set as a Vercel project env var. */
export const API_ORIGIN = (
  process.env.SEO_API_URL ??
  process.env.VITE_API_URL ??
  'https://pc-paradis-api.onrender.com'
).replace(/\/+$/, '')

/**
 * Render runs on a free-tier instance that sleeps after 15 minutes, and a cold
 * start takes about a minute. Waiting that out would be worse than serving the
 * plain shell, so requests are abandoned quickly and the response is then
 * marked uncacheable so the CDN retries rather than pinning the fallback.
 */
export const UPSTREAM_TIMEOUT_MS = 3000

const CACHE_OK = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
const CACHE_MISSING = 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600'
const CACHE_FALLBACK = 'public, max-age=0, s-maxage=0, must-revalidate'

export function cacheHeaderFor(status: number, degraded: boolean): string {
  if (degraded) return CACHE_FALLBACK
  return status === 200 ? CACHE_OK : CACHE_MISSING
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function esc(value: string): string {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c])
}

/** `</script>` inside JSON-LD would close the block early. */
function jsonLdSafe(blocks: Record<string, unknown>[]): string {
  return JSON.stringify(blocks.length === 1 ? blocks[0] : blocks)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/[\u2028\u2029]/g, '')
}

function metaTag(kind: 'name' | 'property', key: string, content: string): string {
  return content ? `<meta ${kind}="${key}" content="${esc(content)}">` : ''
}

export function headTags(meta: SeoMeta): string {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    metaTag('name', 'description', meta.description),
    metaTag('name', 'robots', meta.robots),
    meta.canonical ? `<link rel="canonical" href="${esc(meta.canonical)}">` : '',
    metaTag('property', 'og:title', meta.title),
    metaTag('property', 'og:description', meta.description),
    metaTag('property', 'og:type', meta.og_type),
    metaTag('property', 'og:url', meta.canonical),
    metaTag('property', 'og:site_name', meta.og_site_name),
    metaTag('property', 'og:locale', meta.og_locale),
    metaTag('property', 'og:image', meta.og_image ?? ''),
    metaTag('name', 'twitter:card', 'summary_large_image'),
    metaTag('name', 'twitter:title', meta.title),
    metaTag('name', 'twitter:description', meta.description),
    metaTag('name', 'twitter:image', meta.og_image ?? ''),
  ].filter(Boolean)

  if (meta.jsonld.length) {
    tags.push(`<script type="application/ld+json">${jsonLdSafe(meta.jsonld)}</script>`)
  }
  return tags.join('\n    ')
}

/**
 * Crawler-visible content for clients that do not run JavaScript.
 *
 * It sits in a <noscript>, not in #root. Google renders the page and sees the
 * real DOM; putting a second copy of the content in the body would either be
 * wiped by React on mount (a visible flash) or need hiding, which starts to
 * look like cloaking. A <noscript> is unambiguous and costs nothing.
 */
export function noscriptBody(meta: SeoMeta): string {
  const parts = [`<h1>${esc(meta.h1 || meta.title)}</h1>`]
  for (const paragraph of meta.paragraphs) {
    if (paragraph) parts.push(`<p>${esc(paragraph)}</p>`)
  }
  if (meta.links.length) {
    const items = meta.links
      .map((link) => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`)
      .join('')
    parts.push(`<nav><ul>${items}</ul></nav>`)
  }
  return `<noscript>${parts.join('')}</noscript>`
}

// The shell ships a static title and description for every page; they are
// stripped before the per-page ones go in so the document never has two.
const STATIC_HEAD_TAGS = [
  /<title>[\s\S]*?<\/title>\s*/i,
  /<meta\s+name="description"[\s\S]*?>\s*/i,
  /<meta\s+property="og:title"[\s\S]*?>\s*/i,
  /<meta\s+property="og:description"[\s\S]*?>\s*/i,
  /<meta\s+property="og:type"[\s\S]*?>\s*/i,
  /<meta\s+name="twitter:card"[\s\S]*?>\s*/i,
]

/** The homepage hero preloads, which only the homepage can use. */
const HERO_PRELOADS = /<link rel="preload" href="\/hero-[^"]*"[^>]*>\s*/g

export function inject(shell: string, meta: SeoMeta, path = '/'): string {
  let html = shell
  for (const pattern of STATIC_HEAD_TAGS) html = html.replace(pattern, '')

  // index.html preloads the homepage hero at high priority. On a listing or
  // category page that image is never rendered, so the preload spends ~134 kB
  // of a phone's first round trip competing with the image that *is* the LCP.
  if (path !== '/') html = html.replace(HERO_PRELOADS, '')

  html = html.replace('</head>', `  ${headTags(meta)}
  </head>`)
  return html.replace('<body>', `<body>
    ${noscriptBody(meta)}`)
}

/**
 * The built index.html.
 *
 * Bundled with the function through `functions.includeFiles` in vercel.json, so
 * normally this is a local read. The CDN fetch is a fallback in case the bundled
 * copy is not where it is expected: without a shell there is no response at all,
 * so it is worth the second route.
 */
let cachedShell: string | null = null

export async function loadShell(requestUrl: string): Promise<string> {
  if (cachedShell) return cachedShell

  const candidates = [
    join(process.cwd(), 'dist', 'index.html'),
    join(process.cwd(), 'index.html'),
    join(process.cwd(), 'marketplace', 'frontend', 'dist', 'index.html'),
  ]
  for (const candidate of candidates) {
    try {
      cachedShell = await readFile(candidate, 'utf8')
      return cachedShell
    } catch {
      // try the next candidate
    }
  }

  const response = await fetch(new URL('/index.html', requestUrl))
  if (!response.ok) throw new Error(`shell unavailable: HTTP ${response.status}`)
  cachedShell = await response.text()
  return cachedShell
}

export async function fetchMeta(path: string): Promise<SeoMeta> {
  const url = `${API_ORIGIN}/api/v1/seo/page/?path=${encodeURIComponent(path)}`
  const response = await fetch(url, {
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`metadata unavailable: HTTP ${response.status}`)
  return (await response.json()) as SeoMeta
}
