import { useMemo, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Package, SlidersHorizontal, X } from 'lucide-react'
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
import type { Category } from '@/types/product'
import { useSEO } from '@/hooks/useSEO'
import { useT } from '@/i18n'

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
export default function CatalogPage() {
  const { t } = useT()
  const [searchParams, setSearchParams] = useSearchParams()

  const q = searchParams.get('q') ?? undefined
  const shop = searchParams.get('shop') ?? undefined
  const ordering = searchParams.get('ordering') ?? '-created_at'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const values = useMemo(() => parseValues(searchParams), [searchParams])
  const cat = values.category

  useSEO({ title: cat ? `${cat} — PC Paradis` : 'Catalogue — PC Paradis' })

  const { data: optionsData } = useQuery({
    queryKey: ['filter-options', cat],
    queryFn: () => categoryService.getFilterOptions(cat!).then((r) => r.data),
    enabled: !!cat,
  })

  const { data: categoryTree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
  })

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

  const onFiltersChange = (v: FilterValues) => updateParams(toUrlPatch(v, values))

  /** One removable chip per active filter, shown above the results. */
  const activeFilters: { key: string; label: ReactNode; remove: () => void }[] = []
  const change = (patch: Partial<FilterValues>) => onFiltersChange({ ...values, ...patch })
  if (values.category)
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white font-display">
            {t('catalog.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {products ? `${products.count} ${t('catalog.results')}` : t('common.loading')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Mobile: filter drawer */}
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                className="lg:hidden btn-secondary px-4 py-2 text-sm"
                aria-label={t('catalog.filters')}
              >
                <SlidersHorizontal size={16} />
                {t('catalog.filters')}
                {activeFilters.length > 0 && (
                  <span className="ml-1 rounded-full bg-primary-600 text-white text-xs px-1.5 min-w-5 text-center">
                    {activeFilters.length}
                  </span>
                )}
              </button>
            </DialogTrigger>
            <DialogContent title={t('catalog.filters')} className="pb-0 sm:pb-0">
              <FilterPanel {...panelProps} />
              {/* Stays in view at the bottom of the scrolling dialog. */}
              <div className="sticky bottom-0 -mx-5 px-5 pb-5 sm:-mx-6 sm:px-6 sm:pb-6 mt-4 pt-3 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex gap-2">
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
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm max-w-[11rem] sm:max-w-none"
          >
            {ORDERING_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.labelKey)}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="flex gap-6">
        {/* Desktop: sidebar */}
        <aside className="hidden lg:block w-64 flex-shrink-0">
          <div className="card p-4 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                {t('catalog.filters')}
              </h2>
              {activeFilters.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                >
                  {t('catalog.clearAll')}
                </button>
              )}
            </div>
            <FilterPanel {...panelProps} />
          </div>
        </aside>

        {/* Results */}
        <section className="flex-1 min-w-0">
          {categoryChips.length > 0 && (
            <nav
              aria-label="Sous-catégories"
              className="flex gap-2 overflow-x-auto overscroll-x-contain scrollbar-none pb-2 mb-3 -mx-4 px-4 sm:-mx-1 sm:px-1"
              data-testid="subcategory-chips"
            >
              {categoryChips.map((c) => {
                const active = cat === c.slug
                return (
                  <button
                    key={c.slug}
                    type="button"
                    aria-pressed={active}
                    onClick={() => change({ category: active && !activeFamily ? undefined : c.slug, attrs: {} })}
                    className={
                      'shrink-0 inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-sm whitespace-nowrap border transition-colors ' +
                      (active
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-primary-400')
                    }
                  >
                    {c.label}
                    {c.count !== undefined && (
                      <span className={active ? 'text-primary-100 text-xs' : 'text-gray-400 text-xs'}>{c.count}</span>
                    )}
                  </button>
                )
              })}
            </nav>
          )}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4" data-testid="active-filters">
              {activeFilters.map((f) => (
                <span
                  key={f.key}
                  className="inline-flex items-center gap-1 text-xs bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 pl-2.5 pr-1 py-1 rounded-full"
                >
                  {f.label}
                  <button
                    type="button"
                    onClick={f.remove}
                    aria-label={`Retirer le filtre ${typeof f.label === 'string' ? f.label : ''}`.trim()}
                    className="p-1 -my-0.5 rounded-full hover:bg-primary-200 dark:hover:bg-primary-800"
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 underline"
              >
                {t('catalog.clearAll')}
              </button>
            </div>
          )}
          {error ? (
            <div className="card p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              {getErrorMessage(error)}
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-gray-200 dark:bg-gray-700" />
                  <div className="p-3 space-y-2">
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : !products || products.results.length === 0 ? (
            <div className="card p-10 text-center" data-testid="catalog-empty">
              <Package size={48} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">{t('catalog.empty')}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4" data-testid="catalog-grid">
                {products.results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={(p) => updateParams({ page: p === 1 ? null : String(p) }, false)}
                className="mt-8"
              />
            </>
          )}

          {cat && (
            <p className="mt-6 text-xs text-gray-400 text-center">
              {t('catalog.filteredBy')}{' '}
              <Link to="/products" className="text-primary-600 dark:text-primary-400 underline">
                {t('catalog.clearCategory')}
              </Link>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
