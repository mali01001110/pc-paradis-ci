/**
 * Catch-all for public pages: serves the SPA shell with the head and status
 * code the requested path actually deserves.
 *
 * Reached through the `/:path*` rewrite in vercel.json. Static files and the
 * other functions are matched by the filesystem first, so only page requests
 * arrive here.
 */
import {
  cacheHeaderFor,
  fetchMeta,
  inject,
  loadShell,
  type SeoMeta,
} from './_seo'

/** Paths that look like a missing asset, not a page. */
const ASSET_LIKE = /\.[a-z0-9]{2,5}$/i

/**
 * The path the visitor asked for.
 *
 * The rewrite in vercel.json passes it as `?path=`. Returns null when only the
 * function's own path is visible, which would mean the rewrite is misconfigured
 * — answering 404 for every page then would be far worse than serving the plain
 * shell, so the caller degrades instead of guessing.
 */
function requestedPath(request: Request): string | null {
  const url = new URL(request.url)
  const fromQuery = url.searchParams.get('path')
  const path = fromQuery && fromQuery.startsWith('/') ? fromQuery : url.pathname
  if (path.startsWith('/api/')) return null
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

function htmlResponse(body: string, status: number, cache: string): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': cache,
      'X-Robots-Tag': status === 200 ? 'all' : 'noindex',
    },
  })
}

export default async function handler(request: Request): Promise<Response> {
  const path = requestedPath(request)

  let shell: string
  try {
    shell = await loadShell(request.url)
  } catch {
    // Nothing can be served without the shell; let the platform show its error
    // rather than inventing a page.
    return new Response('Service Unavailable', { status: 503 })
  }

  if (path === null) {
    return htmlResponse(shell, 200, cacheHeaderFor(200, true))
  }

  if (ASSET_LIKE.test(path)) {
    return htmlResponse(shell, 404, cacheHeaderFor(404, false))
  }

  let meta: SeoMeta
  try {
    meta = await fetchMeta(path)
  } catch {
    // A cold or unreachable API must not take the site down: serve the plain
    // shell, let React fetch its own data, and mark it uncacheable so the next
    // request tries again instead of pinning a head-less page for an hour.
    return htmlResponse(shell, 200, cacheHeaderFor(200, true))
  }

  if (meta.location && meta.status >= 300 && meta.status < 400) {
    return new Response(null, {
      status: meta.status,
      headers: { Location: meta.location, 'Cache-Control': cacheHeaderFor(meta.status, false) },
    })
  }

  const status = meta.status === 404 || meta.status === 410 ? meta.status : 200
  return htmlResponse(inject(shell, meta, path), status, cacheHeaderFor(status, false))
}
