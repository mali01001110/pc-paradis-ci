import { useCallback, useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CloudOff, FolderOpen } from 'lucide-react'
import { categoryService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import { CategoryShowcase, CategoryShowcaseSkeleton } from '@/components/CategoryShowcase'
import type { FlatCategory } from '@/components/CategoryShowcase'
import type { Category } from '@/types/product'
import { PageHero } from '@/components/ui/PageHero'
import { EmptyState } from '@/components/ui/EmptyState'
import { useSEO } from '@/hooks/useSEO'
import { routes } from '@/lib/routes'

const FAMILY_ORDER = ['Composants Internes', 'Composants Externes', 'Accessoires', 'PC Complets']

interface FamilyGroup {
  name: string
  slug: string
  children: FlatCategory[]
}

function toFamily(parent: Category): FamilyGroup {
  return {
    name: parent.name,
    slug: parent.slug,
    children: (parent.children ?? []).map((child) => ({
      id: child.id,
      name: child.name,
      slug: child.slug,
      parentName: parent.name,
    })),
  }
}

function buildFamilies(tree: Category[]): FamilyGroup[] {
  const families: FamilyGroup[] = []
  const seen = new Set<string>()
  for (const name of FAMILY_ORDER) {
    const parent = tree.find((c) => c.name === name)
    if (!parent) continue
    seen.add(parent.slug)
    families.push(toFamily(parent))
  }
  for (const parent of tree) {
    if (seen.has(parent.slug)) continue
    families.push(toFamily(parent))
  }
  return families
}

export default function CategoriesPage() {
  const location = useLocation()
  const { data: categoryTree, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
    staleTime: 1000 * 60 * 60 * 24,
    retry: 1,
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  const families = useMemo(() => buildFamilies(categoryTree ?? []), [categoryTree])

  useSEO({
    title: 'Matériel PC et gaming à Abidjan | PC Paradis',
    description:
      'Parcourez les catégories de matériel PC et gaming disponibles en Côte d’Ivoire : composants, périphériques, accessoires et PC complets.',
    canonical: routes.categories,
  })

  const retry = useCallback(() => refetch(), [refetch])

  return (
    <>
      <PageHero
        eyebrow="Catalogue"
        title="Toutes les catégories"
        description="Parcourez les quatre familles : composants internes, composants externes, accessoires et PC complets."
      >
        {/* Jump links to each family below. */}
        {families.length > 0 && (
          <nav aria-label="Familles de produits" className="mt-7 sm:mt-8">
            <ul role="list" className="flex flex-wrap gap-2">
              {families.map((family) => (
                <li key={family.slug}>
                  <a
                    href={`#family-${family.slug}`}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 text-[13px] font-medium text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.12] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
                  >
                    {family.name}
                    <span className="tabular-nums text-white/45">{family.children.length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </PageHero>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {isError ? (
          <EmptyState
            icon={CloudOff}
            tone="warning"
            title="Les catégories n’ont pas pu être chargées"
            description={getErrorMessage(error)}
            action={
              <button onClick={retry} className="btn-secondary text-sm">
                Réessayer
              </button>
            }
          />
        ) : isLoading ? (
          <div className="space-y-14">
            {Array.from({ length: 3 }).map((_, i) => (
              <CategoryShowcaseSkeleton key={i} count={5} variant="tile" />
            ))}
          </div>
        ) : families.length === 0 ? (
          <EmptyState icon={FolderOpen} title="Aucune catégorie disponible." />
        ) : (
          <div className="space-y-14 sm:space-y-20">
            {families.map((family) => (
              <section key={family.slug} aria-labelledby={`family-${family.slug}`}>
                {/* The jump links land here, clear of the sticky header. */}
                <div id={`family-${family.slug}`} className="mb-6 scroll-mt-24 sm:mb-8">
                  <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-gray-900 dark:text-white sm:text-3xl">
                    {family.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">
                    {family.children.length > 0
                      ? `${family.children.length} sous-catégorie${family.children.length > 1 ? 's' : ''}`
                      : 'Aucune sous-catégorie'}
                  </p>
                </div>

                {family.children.length > 0 && (
                  <CategoryShowcase categories={family.children} variant="tile" />
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
