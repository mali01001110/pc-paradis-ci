import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CloudOff } from 'lucide-react'
import { categoryService, productService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { useSEO } from '@/hooks/useSEO'
import {
  CategoryShowcase,
  CategoryShowcaseSkeleton,
  flattenCategories,
  type FlatCategory,
} from '@/components/CategoryShowcase'
import { HomeHero, type HeroStat } from '@/components/home/HomeHero'
import { HowItWorks } from '@/components/home/HowItWorks'
import { SellerBand } from '@/components/home/SellerBand'

// Homepage product/category queries stay fresh longer (10 min) to avoid
// refetches on window focus and across the shared section/carousel queries.
const HOME_STALE_TIME = 1000 * 60 * 10

// Other pages set their own title; restore the site's (as in index.html) on
// the way back home.
const HOME_TITLE = "PC Paradis — Hardware PC & Gaming en Côte d'Ivoire"
const HOME_DESCRIPTION =
  "PC Paradis — Achetez et vendez du matériel PC, gaming et informatique en Côte d'Ivoire. Annonces gratuites pour les vendeurs."

export default function HomePage() {
  useSEO({ title: HOME_TITLE, description: HOME_DESCRIPTION })
  const { seller } = useAuth()
  const [searchParams] = useSearchParams()
  const catParam = searchParams.get('cat') ?? ''

  const {
    data: categoryTree,
    isLoading: treeLoading,
    isError: categoryTreeError,
    error: categoryTreeFetchError,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
    staleTime: HOME_STALE_TIME,
  })

  // Only the total is shown: one listing is the smallest page the API serves.
  const {
    data: productCountData,
    isLoading: productCountLoading,
    isError: productCountError,
  } = useQuery({
    queryKey: ['product-count'],
    queryFn: () => productService.listProducts({ page_size: '1' }),
    staleTime: HOME_STALE_TIME,
  })

  const flatCats = useMemo(() => flattenCategories(categoryTree ?? []), [categoryTree])
  const productSubcategoryCount = useMemo(
    () =>
      (categoryTree ?? []).reduce(
        (count, parent) => count + (parent.children?.length ?? 0),
        0
      ),
    [categoryTree]
  )

  const internalCats = useMemo((): FlatCategory[] => {
    const node =
      (categoryTree ?? []).find((c) => c.slug === 'composants-internes') ??
      (categoryTree ?? []).find((c) => c.name.toLowerCase().includes('composants internes'))
    if (!node?.children?.length) return []
    return node.children.map((child) => ({
      id: child.id,
      name: child.name,
      slug: child.slug,
      parentName: node.name,
    }))
  }, [categoryTree])

  const categoryName = (slug: string) => {
    const found = flatCats.find((c) => c.slug === slug)
    if (found) return found.name
    const topLevel = categoryTree?.find((c) => c.slug === slug)
    return topLevel?.name ?? slug
  }

  const stats: HeroStat[] = [
    {
      label: 'Annonces',
      // A failed request is not "0 listings": show the figure as unavailable.
      value: productCountLoading
        ? '…'
        : productCountError
          ? null
          : (productCountData?.data.count ?? 0).toLocaleString('fr-FR'),
    },
    {
      label: 'Sous-catégories de produits',
      value: treeLoading
        ? '…'
        : categoryTreeError
          ? null
          : productSubcategoryCount.toLocaleString('fr-FR'),
    },
    { label: 'Gratuit', value: '100 %' },
  ]

  return (
    <>
      <HomeHero
        stats={stats}
        categoryName={categoryName}
        sellerCta={
          seller
            ? { to: '/seller/products/new', label: 'Publier une annonce' }
            : { to: '/auth/register', label: 'Vendre gratuitement' }
        }
      />

      {/* One soft aurora behind both light sections, for their glass cards. */}
      <div className="home-aurora">
        <section aria-labelledby="home-categories-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                Catalogue
              </p>
              <h2
                id="home-categories-title"
                className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-gray-900 text-balance dark:text-white sm:text-4xl"
              >
                Composants internes
              </h2>
              <p className="mt-3 text-pretty text-gray-600 dark:text-gray-400">
                Tout pour monter ou faire évoluer votre configuration.
              </p>
            </div>
            <Link
              to="/categories"
              className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg text-sm font-semibold text-primary-600 transition-colors hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:text-primary-400 dark:hover:text-primary-300 dark:focus-visible:ring-offset-[#0f0a1e] sm:self-auto"
            >
              Toutes les catégories
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          {categoryTreeError ? (
            <div className="glass-card flex flex-col items-center rounded-2xl px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl border border-amber-200 bg-gradient-to-b from-white to-amber-50 text-amber-600 shadow-[inset_0_1px_0_#fff] dark:border-amber-400/20 dark:from-amber-400/15 dark:to-amber-500/5 dark:text-amber-300 dark:shadow-none">
                <CloudOff size={22} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-lg font-semibold text-gray-900 dark:text-white">
                Les catégories n’ont pas pu être chargées
              </p>
              <p className="mt-1 max-w-md text-balance text-sm text-gray-600 dark:text-gray-400">
                Le service ne répond pas pour le moment. Réessayez dans un instant.
              </p>
              {/* The technical detail, for whoever has to fix it. */}
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">{getErrorMessage(categoryTreeFetchError)}</p>
              <button onClick={() => void refetchCategories()} className="btn-secondary mt-5 text-sm">
                Réessayer
              </button>
            </div>
          ) : treeLoading ? (
            <CategoryShowcaseSkeleton count={10} variant="tile" />
          ) : internalCats.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center dark:border-white/[0.12]">
              <p className="mb-4 text-gray-600 dark:text-gray-400">
                Aucune sous-catégorie de composants internes disponible.
              </p>
              <button onClick={() => void refetchCategories()} className="btn-secondary text-sm">
                Actualiser
              </button>
            </div>
          ) : (
            <CategoryShowcase categories={internalCats} activeSlug={catParam} variant="tile" />
          )}
        </section>

        <HowItWorks />
      </div>

      <SellerBand isSeller={Boolean(seller)} />
    </>
  )
}
