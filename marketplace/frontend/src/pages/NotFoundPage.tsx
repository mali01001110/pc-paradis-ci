import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { categoryService } from '@/services/productService'
import { PageHero } from '@/components/ui/PageHero'
import { NightSearch } from '@/components/ui/NightSearch'
import { routes } from '@/lib/routes'
import { useSEO } from '@/hooks/useSEO'

/**
 * The `*` route. Before this existed an unknown path rendered a blank white
 * page with a 200 status — the worst possible soft-404 signal. The edge
 * renderer now answers these paths with a real 404 status; this is the body.
 */
export default function NotFoundPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  useSEO({
    title: 'Page introuvable | PC Paradis',
    robots: 'noindex, follow',
  })

  const { data: categoryTree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
    staleTime: 1000 * 60 * 60 * 24,
  })

  return (
    <>
      <PageHero
        eyebrow="Erreur 404"
        title="Cette page n'existe pas"
        description="Le lien est peut-être expiré ou l'annonce a été retirée. Lancez une recherche ou repartez d'une catégorie."
      >
        <NightSearch
          id="notfound-search"
          label="Rechercher une annonce"
          value={query}
          onChange={setQuery}
          onSubmit={() => navigate(query.trim() ? routes.search(query.trim()) : routes.catalogue)}
          className="mt-6 max-w-2xl sm:mt-8"
        />
      </PageHero>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Parcourir les catégories
        </h2>
        <ul role="list" className="mt-5 flex flex-wrap gap-2">
          {(categoryTree ?? []).map((family) => (
            <li key={family.slug}>
              <Link to={routes.category(family.slug)} className="btn-secondary text-sm">
                {family.name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={routes.catalogue} className="btn-primary px-6">
            Toutes les annonces
          </Link>
          <Link to={routes.categories} className="btn-secondary px-6">
            Toutes les catégories
          </Link>
        </div>
      </div>
    </>
  )
}
