/**
 * Serves the sitemaps on the public domain.
 *
 * Django generates them, but it answers on a different origin
 * (pc-paradis-api.onrender.com), and a sitemap may only list URLs on the host
 * that serves it. Worse, the SPA rewrite used to swallow /sitemap.xml and
 * return HTML with a 200, so the site effectively had no sitemap at all.
 *
 * Proxying keeps the Render instance off the crawler's critical path: the CDN
 * holds each response for an hour and will serve a stale copy for a day while
 * it revalidates, so a sleeping free-tier instance costs at most one slow fetch.
 */
import { API_ORIGIN } from './_seo'

const SECTIONS = new Set(['pages', 'categories', 'produits', 'boutiques'])
const TIMEOUT_MS = 20000

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const section = url.searchParams.get('section')

  if (section && !SECTIONS.has(section)) {
    return new Response('Not Found', { status: 404 })
  }

  const upstream = new URL(
    section ? `/sitemap-${section}.xml` : '/sitemap.xml',
    `${API_ORIGIN}/`
  )
  // Django paginates large sections with ?p=N.
  const page = url.searchParams.get('p')
  if (page) upstream.searchParams.set('p', page)

  let response: Response
  try {
    response = await fetch(upstream, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'application/xml' },
    })
  } catch {
    return new Response('Sitemap temporarily unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  if (!response.ok) {
    return new Response('Not Found', { status: 404 })
  }

  return new Response(await response.text(), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
