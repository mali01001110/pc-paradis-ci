/**
 * The public URL scheme (docs/seo/keyword-map.md §2).
 *
 * Mirrors `backend/apps/seo/paths.py` — both must agree, because the backend
 * builds the canonical tags and the sitemap from its copy while the app builds
 * its links from this one.
 *
 * Every public path is French, lowercase, hyphenated and carries no trailing
 * slash. Listing URLs deliberately omit the category segment: the catalogue has
 * already been reparented twice, and with the category in the path every
 * reparenting silently changes listing URLs.
 */
export const routes = {
  home: '/',
  categories: '/categories',
  catalogue: '/annonces',
  sellers: '/vendeurs',
  sell: '/vendre-sur-pc-paradis',
  category: (slug: string) => `/categorie/${slug}`,
  product: (slug: string) => `/produit/${slug}`,
  shop: (slug: string) => `/boutique/${slug}`,
  /** Catalogue scoped to a search term. */
  search: (term: string) => `${routes.catalogue}?q=${encodeURIComponent(term)}`,
} as const

/** Legacy English path -> its French replacement, for the client-side fallback.
 *  Vercel answers these with a real 301; these routes only catch in-app links
 *  and direct hits that bypass the edge rules (e.g. local `vite preview`). */
export const LEGACY_REDIRECTS: Record<string, string> = {
  '/products': routes.catalogue,
  '/sellers': routes.sellers,
  // Renamed category: the slug is the URL, so the old one has to keep working.
  '/categorie/refroidissement-cpu': routes.category('refroidissement-a-air'),
}
