import { useParams } from 'react-router-dom'
import CatalogPage from '@/pages/CatalogPage'
import NotFoundPage from '@/pages/NotFoundPage'

/**
 * /categorie/:slug — the main ranking surface (docs/seo/keyword-map.md §4-5).
 *
 * Categories previously had no URL of their own: they were a `?cat=` query
 * param on the catalogue, and the sitemap advertised them as `/?cat=<slug>`
 * homepage links that stopped returning results. Each of the 4 families and 29
 * leaves now has a real, crawlable address.
 *
 * The listing grid, facets, sorting and pagination are the catalogue's, driven
 * here by the route instead of the query string, so there is one implementation
 * rather than two.
 */
export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  if (!slug) return <NotFoundPage />
  return <CatalogPage lockedCategory={slug} />
}
