import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { CloudOff, PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { productService, categoryService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import ProductCard from '@/components/ProductCard'
import { Pagination } from '@/components/ui/Pagination'
import {
  FilterPanel,
  POSTED_WITHIN_OPTIONS,
  categoryCount,
  findFamily,
  splitList,
  type FilterValues,
} from '@/components/ui/FilterPanel'
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@/components/ui/Dialog'
import { PageHero } from '@/components/ui/PageHero'
import { NightSearch } from '@/components/ui/NightSearch'
import { EmptyState } from '@/components/ui/EmptyState'
import type { Category } from '@/types/product'
import { useSEO } from '@/hooks/useSEO'
import { useT } from '@/i18n'
import { routes } from '@/lib/routes'
import { cn } from '@/lib/utils'
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs'

const PAGE_SIZE = 24

const ORDERING_OPTIONS = [
  { value: '-created_at', labelKey: 'catalog.orderRecent' },
  { value: 'price', labelKey: 'catalog.orderPriceAsc' },
  { value: '-price', labelKey: 'catalog.orderPriceDesc' },
  { value: '-views_count', labelKey: 'catalog.orderPopular' },
] as const

function parseValues(searchParams: URLSearchParams): FilterValues {
  const attrs: Record<string, string> = {}
  searchParams.forEach((value, key) => {
    if (key.startsWith('attr_')) attrs[key.slice(5)] = value
  })
  const get = (key: string) => searchParams.get(key) || undefined
  return {
    attrs,
    category: get('cat'),
    minPrice: get('min_price'),
    maxPrice: get('max_price'),
    condition: get('condition'),
    brands: get('brands'),
    city: get('city'),
    commune: get('commune'),
    postedWithin: get('posted_within'),
    hasImages: searchParams.get('has_images') === 'true' || undefined,
  }
}

/** FilterValues -> URL params (null deletes the param). */
function toUrlPatch(v: FilterValues, previous: FilterValues): Record<string, string | null> {
  return {
    // Remove attribute params that are no longer selected, then set the rest.
    ...Object.fromEntries(Object.keys(previous.attrs).map((k) => [`attr_${k}`, null])),
    ...Object.fromEntries(Object.entries(v.attrs).map(([k, val]) => [`attr_${k}`, val])),
    cat: v.category ?? null,
    min_price: v.minPrice ?? null,
    max_price: v.maxPrice ?? null,
    condition: v.condition ?? null,
    brands: v.brands ?? null,
    city: v.city ?? null,
    commune: v.commune ?? null,
    posted_within: v.postedWithin ?? null,
    has_images: v.hasImages ? 'true' : null,
  }
}

const CONDITION_LABELS: Record<string, string> = {
  NEUF: 'Neuf',
  OCCASION: 'Occasion',
  RECONDITIONNE: 'Reconditionné',
  UTILISE: 'Utilisé',
}

function findCategoryNode(tree: Category[] | undefined, slug: string): Category | undefined {
  for (const family of tree ?? []) {
    if (family.slug === slug) return family
    const leaf = family.children?.find((c) => c.slug === slug)
    if (leaf) return leaf
  }
  return undefined
}

function findCategoryName(tree: Category[] | undefined, slug: string): string {
  for (const family of tree ?? []) {
    if (family.slug === slug) return family.name
    const leaf = family.children?.find((c) => c.slug === slug)
    if (leaf) return leaf.name
  }
  return slug
}

function formatAmount(raw: string): string {
  const n = Number(raw)
  return Number.isFinite(n) ? n.toLocaleString('fr-FR') : raw
}

/**
 * Full catalog with faceted filters (spec §34). Filters live in the URL so
 * results are shareable and back/forward works. Dynamic facets come from the
 * category's filter-options endpoint.
 */
export interface CatalogPageProps {
  /**
   * Category owned by the route rather than by `?cat=`, set when this renders
   * as /categorie/:slug. Changing category then navigates to the sibling
   * category URL instead of writing a query param, so a category page never
   * has two addresses.
   */
  lockedCategory?: string
}

export default function CatalogPage({ lockedCategory }: CatalogPageProps = {}) {
  const { t } = useT()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const q = searchParams.get('q') ?? undefined
  const shop = searchParams.get('shop') ?? undefined
  const ordering = searchParams.get('ordering') ?? '-created_at'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const urlValues = useMemo(() => parseValues(searchParams), [searchParams])
  const cat = lockedCategory ?? urlValues.category
  // The filter panel and the chips read the effective category, whichever of
  // the route or the query string supplied it.
  const values = useMemo<FilterValues>(
    () => (lockedCategory ? { ...urlValues, category: lockedCategory } : urlValues),
    [urlValues, lockedCategory]
  )

  const { data: optionsData } = useQuery({
    queryKey: ['filter-options', cat],
    queryFn: () => categoryService.getFilterOptions(cat!).then((r) => r.data),
    enabled: !!cat,
  })

  const { data: categoryTree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
  })

  // The category's display name once the tree is in (never the raw slug).
  const catName = cat && categoryTree ? findCategoryName(categoryTree, cat) : undefined
  // Editorial copy comes from the Category row, written in the Django admin:
  // `description` above the grid, `guide` below it. Both are optional and
  // nothing is generated when they are empty.
  const catNode = cat && categoryTree ? findCategoryNode(categoryTree, cat) : undefined
  // Only the clean category and catalogue URLs are indexable; every filter,
  // sort and search combination canonicalises to its parent and is noindexed
  // (docs/seo/keyword-map.md §6, §9). The server render is authoritative — this
  // keeps client-side navigation in step with it.
  const isCleanUrl = [...searchParams.keys()].length === 0
  useSEO({
    title: catName
      ? `${catName} à Abidjan — Prix en FCFA | PC Paradis`
      : 'Annonces matériel informatique à Abidjan | PC Paradis',
    description: catName
      ? `Annonces de ${catName.toLowerCase()} en Côte d'Ivoire, neuf et occasion. Contactez le vendeur par téléphone ou WhatsApp.`
      : "Les annonces de matériel PC, gaming et informatique en Côte d'Ivoire. Filtrez par catégorie, marque, état, prix et ville.",
    canonical: lockedCategory ? routes.category(lockedCategory) : routes.catalogue,
    robots: isCleanUrl ? 'index, follow' : 'noindex, follow',
  })

  // The search field in the header edits `q`; it follows the URL (back and
  // forward, a new search from the homepage).
  const [query, setQuery] = useState(q ?? '')
  useEffect(() => {
    setQuery(q ?? '')
  }, [q])

  const { data: facets } = useQuery({
    queryKey: ['product-facets', cat ?? null],
    queryFn: () => productService.getFacets(cat).then((r) => r.data),
  })

  const params = useMemo(() => {
    const p: Record<string, string> = { page: String(page), ordering }
    if (cat) p.category = cat
    if (q) p.q = q
    if (shop) p.shop = shop
    if (values.minPrice) p.min_price = values.minPrice
    if (values.maxPrice) p.max_price = values.maxPrice
    if (values.condition) p.condition = values.condition
    if (values.brands) p.brand_slug = values.brands
    if (values.city) p.city = values.city
    if (values.commune) p.commune = values.commune
    if (values.postedWithin) p.posted_within = values.postedWithin
    if (values.hasImages) p.has_images = 'true'
    for (const [key, value] of Object.entries(values.attrs)) p[`attr_${key}`] = value
    return p
  }, [cat, q, shop, ordering, page, values])

  const { data: products, isLoading, error } = useQuery({
    queryKey: ['catalog', params],
    queryFn: () => productService.listProducts(params).then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  /** Merge a filter change into the URL, resetting the page. */
  const updateParams = (patch: Record<string, string | null | undefined>, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === undefined || value === '') next.delete(key)
      else next.set(key, value)
    }
    if (resetPage) next.delete('page')
    setSearchParams(next, { replace: false })
  }

  const totalPages = products ? Math.ceil(products.count / PAGE_SIZE) : 0

  const onFiltersChange = (v: FilterValues) => {
    if (lockedCategory) {
      // The route owns the category here, so a category change is a navigation.
      if (v.category !== lockedCategory) {
        navigate(v.category ? routes.category(v.category) : routes.catalogue)
        return
      }
      const patch = toUrlPatch(v, values)
      delete patch.cat
      updateParams(patch)
      return
    }
    updateParams(toUrlPatch(v, values))
  }

  /** One removable chip per active filter, shown above the results. */
  const activeFilters: { key: string; label: ReactNode; remove: () => void }[] = []
  const change = (patch: Partial<FilterValues>) => onFiltersChange({ ...values, ...patch })
  // No removable category chip on a category page: the category is the page.
  if (values.category && !lockedCategory)
    activeFilters.push({
      key: 'cat',
      label: findCategoryName(categoryTree, values.category),
      remove: () => change({ category: undefined, attrs: {} }),
    })
  if (values.minPrice || values.maxPrice)
    activeFilters.push({
      key: 'price',
      label: values.minPrice && values.maxPrice
        ? `${formatAmount(values.minPrice)} – ${formatAmount(values.maxPrice)} FCFA`
        : values.minPrice
          ? `≥ ${formatAmount(values.minPrice)} FCFA`
          : `≤ ${formatAmount(values.maxPrice!)} FCFA`,
      remove: () => change({ minPrice: undefined, maxPrice: undefined }),
    })
  for (const c of splitList(values.condition))
    activeFilters.push({
      key: `condition-${c}`,
      label: CONDITION_LABELS[c] ?? c,
      remove: () =>
        change({ condition: splitList(values.condition).filter((x) => x !== c).join(',') || undefined }),
    })
  for (const b of splitList(values.brands))
    activeFilters.push({
      key: `brand-${b}`,
      label: facets?.brands.find((x) => x.slug === b)?.name ?? b,
      remove: () =>
        change({ brands: splitList(values.brands).filter((x) => x !== b).join(',') || undefined }),
    })
  if (values.city)
    activeFilters.push({ key: 'city', label: values.city, remove: () => change({ city: undefined }) })
  if (values.commune)
    activeFilters.push({ key: 'commune', label: values.commune, remove: () => change({ commune: undefined }) })
  if (values.postedWithin)
    activeFilters.push({
      key: 'posted',
      label: `< ${POSTED_WITHIN_OPTIONS.find((o) => o.value === values.postedWithin)?.label ?? `${values.postedWithin} j`}`,
      remove: () => change({ postedWithin: undefined }),
    })
  if (values.hasImages)
    activeFilters.push({ key: 'photos', label: t('catalog.withPhotos'), remove: () => change({ hasImages: undefined }) })
  for (const [key, val] of Object.entries(values.attrs)) {
    const label = optionsData?.filters.find((f) => f.key === key)?.label ?? key
    activeFilters.push({
      key: `attr-${key}`,
      label: `${label} : ${val.split(',').join(', ')}`,
      remove: () => {
        const attrs = { ...values.attrs }
        delete attrs[key]
        change({ attrs })
      },
    })
  }

  /** Clear every filter; keep the search text, shop and sort order. */
  const clearAll = () =>
    updateParams(Object.fromEntries([...searchParams.keys()]
      .filter((k) => !['q', 'shop', 'ordering'].includes(k))
      .map((k) => [k, null])))

  // Quick category chips above the results: the families, or once a family
  // (or one of its sub-categories) is active, that family's sub-categories.
  const activeFamily = findFamily(categoryTree, cat)

  const crumbs: Crumb[] = cat
    ? [
        { label: 'Accueil', to: routes.home },
        { label: 'Catégories', to: routes.categories },
        ...(activeFamily && activeFamily.slug !== cat
          ? [{ label: activeFamily.name, to: routes.category(activeFamily.slug) }]
          : []),
        { label: catName ?? cat },
      ]
    : [
        { label: 'Accueil', to: routes.home },
        { label: 'Annonces' },
      ]
  const categoryChips: { slug: string; label: string; count?: number }[] = activeFamily
    ? [
        { slug: activeFamily.slug, label: `Tout ${activeFamily.name}`, count: facets ? categoryCount(activeFamily, facets.categories) : undefined },
        ...(activeFamily.children ?? []).map((c) => ({
          slug: c.slug,
          label: c.name,
          count: facets ? facets.categories[c.slug] ?? 0 : undefined,
        })),
      ]
    : (categoryTree ?? []).map((f) => ({
        slug: f.slug,
        label: f.name,
        count: facets ? categoryCount(f, facets.categories) : undefined,
      }))

  const panelProps = {
    options: optionsData?.filters ?? [],
    values,
    onChange: onFiltersChange,
    categories: categoryTree,
    facets,
  }

  // French takes the singular below two (« 0 produit », « 1 produit »).
  const resultCount = products
    ? `${products.count.toLocaleString('fr-FR')} ${products.count < 2 ? 'produit' : t('catalog.results')}`
    : t('common.loading')

  return (
    <>
      <PageHero
        eyebrow={cat ? (activeFamily && activeFamily.slug !== cat ? activeFamily.name : t('catalog.title')) : undefined}
        title={catName ?? t('catalog.title')}
        description={cat ? undefined : 'Toutes les annonces de matériel PC, gaming et informatique.'}
      >
        <NightSearch
          id="catalog-search"
          label="Rechercher dans le catalogue"
          value={query}
          onChange={setQuery}
          onSubmit={() => updateParams({ q: query.trim() || null })}
          className="mt-6 max-w-2xl sm:mt-8"
        />
      </PageHero>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <Breadcrumbs items={crumbs} className="mb-4 sm:mb-6" />

        {catNode?.description && (
          <p className="mb-6 max-w-3xl text-[15px] leading-relaxed text-pretty text-gray-700 dark:text-gray-300 sm:mb-8">
            {catNode.description}
          </p>
        )}

        <div className="flex gap-6 lg:gap-8">
          {/* Desktop: sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="card p-4 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  {t('catalog.filters')}
                </h2>
                {activeFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="rounded text-xs font-medium text-primary-700 dark:text-primary-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    {t('catalog.clearAll')}
                  </button>
                )}
              </div>
              <FilterPanel {...panelProps} />
            </div>
          </aside>

          {/* Results */}
          <section aria-label="Résultats" className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <p className="text-sm font-medium tabular-nums text-gray-600 dark:text-gray-400" aria-live="polite">
                {resultCount}
              </p>
              <div className="flex items-center gap-2">
                {/* Mobile: filter drawer */}
                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="lg:hidden btn-secondary px-4 py-2 text-sm"
                      aria-label={t('catalog.filters')}
                    >
                      <SlidersHorizontal size={16} aria-hidden="true" />
                      {t('catalog.filters')}
                      {activeFilters.length > 0 && (
                        <span className="ml-1 rounded-full bg-primary-600 text-white text-xs px-1.5 min-w-5 text-center tabular-nums">
                          {activeFilters.length}
                        </span>
                      )}
                    </button>
                  </DialogTrigger>
                  <DialogContent title={t('catalog.filters')} className="pb-0 sm:pb-0">
                    <FilterPanel {...panelProps} />
                    {/* Stays in view at the bottom of the scrolling dialog. */}
                    <div className="sticky bottom-0 -mx-5 px-5 pb-5 sm:-mx-6 sm:px-6 sm:pb-6 mt-4 pt-3 bg-white dark:bg-[#140d26] border-t border-gray-900/[0.06] dark:border-white/[0.08] flex gap-2">
                      {activeFilters.length > 0 && (
                        <button type="button" onClick={clearAll} className="btn-secondary py-2.5 text-sm">
                          {t('catalog.clearAll')}
                        </button>
                      )}
                      <DialogClose asChild>
                        <button type="button" className="btn-primary flex-1 py-2.5 text-sm">
                          {t('catalog.showResults')}
                          {products ? ` (${products.count})` : ''}
                        </button>
                      </DialogClose>
                    </div>
                  </DialogContent>
                </Dialog>

                <label htmlFor="catalog-ordering" className="sr-only">{t('catalog.orderBy')}</label>
                <select
                  id="catalog-ordering"
                  value={ordering}
                  onChange={(e) => updateParams({ ordering: e.target.value })}
                  className="input-field w-auto max-w-[11rem] py-2 sm:max-w-none"
                >
                  {ORDERING_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {t(o.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {categoryChips.length > 0 && (
              <nav
                aria-label="Sous-catégories"
                className="flex gap-2 overflow-x-auto overscroll-x-contain scrollbar-none pt-1 pb-3 mb-2 -mx-4 px-4 sm:-mx-1 sm:px-1"
                data-testid="subcategory-chips"
              >
                {categoryChips.map((c) => {
                  const active = cat === c.slug
                  // Real <a href> to the category page rather than a click
                  // handler writing ?cat=: a category is a page, not a filter,
                  // so these have to be links crawlers can follow.
                  return (
                    <Link
                      key={c.slug}
                      to={routes.category(c.slug)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-[background-color,border-color,color] duration-200',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]',
                        active
                          ? 'bg-primary-600 text-white border-primary-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_14px_-8px_rgba(124,58,237,0.8)]'
                          : 'border-white/80 bg-white/70 text-gray-700 shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(46,16,101,0.09)] hover:border-primary-200 hover:text-primary-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:shadow-none dark:hover:border-primary-400/40 dark:hover:text-white'
                      )}
                    >
                      {c.label}
                      {c.count !== undefined && (
                        <span className={cn('text-xs tabular-nums', active ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400')}>
                          {c.count}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </nav>
            )}
            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-5" data-testid="active-filters">
                {activeFilters.map((f) => (
                  <span
                    key={f.key}
                    className="inline-flex items-center gap-1 rounded-full bg-primary-500/10 py-1 pl-3 pr-1 text-xs font-medium text-primary-800 ring-1 ring-inset ring-primary-500/20 dark:bg-primary-400/10 dark:text-primary-200 dark:ring-primary-400/25"
                  >
                    {f.label}
                    <button
                      type="button"
                      onClick={f.remove}
                      aria-label={`Retirer le filtre ${typeof f.label === 'string' ? f.label : ''}`.trim()}
                      className="p-1 -my-0.5 rounded-full transition-colors hover:bg-primary-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded text-xs text-gray-600 underline underline-offset-2 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  {t('catalog.clearAll')}
                </button>
              </div>
            )}
            {error ? (
              <EmptyState
                icon={CloudOff}
                tone="warning"
                title="Les annonces n’ont pas pu être chargées"
                description={getErrorMessage(error)}
              />
            ) : isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4" aria-hidden="true">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="card overflow-hidden">
                    <div className="aspect-[4/3] animate-pulse bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                    <div className="p-3.5 space-y-2">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                      <div className="h-4 w-4/5 animate-pulse rounded bg-gray-900/[0.06] dark:bg-white/[0.06]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : !products || products.results.length === 0 ? (
              <EmptyState
                data-testid="catalog-empty"
                icon={PackageSearch}
                title={t('catalog.empty')}
                description={
                  activeFilters.length > 0
                    ? 'Retirez un filtre ou élargissez la recherche.'
                    : q
                      ? 'Essayez un autre terme de recherche.'
                      : undefined
                }
                action={
                  activeFilters.length > 0 ? (
                    <button type="button" onClick={clearAll} className="btn-secondary text-sm">
                      {t('catalog.clearAll')}
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4" data-testid="catalog-grid">
                  {products.results.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      // The first row is above the fold on every breakpoint.
                      priority={index < 4}
                    />
                  ))}
                </div>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onChange={(p) => updateParams({ page: p === 1 ? null : String(p) }, false)}
                  className="mt-10"
                />
              </>
            )}

            {cat && (
              <p className="mt-8 text-xs text-gray-500 dark:text-gray-400 text-center">
                {t('catalog.filteredBy')}{' '}
                <Link to={routes.catalogue} className="text-primary-700 dark:text-primary-300 underline underline-offset-2">
                  {t('catalog.clearCategory')}
                </Link>
              </p>
            )}
          </section>
        </div>

        {/* Buying guide below the grid, written in the Django admin. */}
        {catNode?.guide && (
          <section aria-labelledby="category-guide" className="mt-14 max-w-3xl sm:mt-20">
            <h2 id="category-guide" className="section-title">
              Bien choisir : {catName}
            </h2>
            <div className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-pretty text-gray-700 dark:text-gray-300">
              {catNode.guide}
            </div>
          </section>
        )}

        {/* Sibling categories: the only inbound links most leaves ever get. */}
        {activeFamily && (activeFamily.children?.length ?? 0) > 0 && (
          <nav aria-labelledby="sibling-categories" className="mt-14 sm:mt-20">
            <h2 id="sibling-categories" className="section-title">
              Autres catégories {activeFamily.name.toLowerCase()}
            </h2>
            <ul role="list" className="mt-4 flex flex-wrap gap-2">
              {(activeFamily.children ?? [])
                .filter((child) => child.slug !== cat)
                .map((child) => (
                  <li key={child.slug}>
                    <Link to={routes.category(child.slug)} className="btn-secondary text-sm">
                      {child.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
        )}
      </div>
    </>
  )
}
