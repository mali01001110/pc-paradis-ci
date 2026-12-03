import { useId, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n'
import type { Category, FilterOption, ProductFacets } from '@/types/product'

export interface FilterValues {
  /** attr_<key> -> raw URL value string (e.g. "8,12", "true", "palit") */
  attrs: Record<string, string>
  /** Category slug (family or leaf). */
  category?: string
  minPrice?: string
  maxPrice?: string
  /** Comma-separated conditions, OR (e.g. "NEUF,OCCASION"). */
  condition?: string
  /** Comma-separated brand slugs, OR (e.g. "msi,asus"). */
  brands?: string
  city?: string
  commune?: string
  /** Published in the last N days. */
  postedWithin?: string
  hasImages?: boolean
}

const CONDITION_OPTIONS = [
  { value: 'NEUF', label: 'Neuf' },
  { value: 'OCCASION', label: 'Occasion' },
  { value: 'RECONDITIONNE', label: 'Reconditionné' },
  { value: 'UTILISE', label: 'Utilisé' },
]

export const PRICE_PRESETS = [
  { label: '< 50 000', min: undefined, max: '50000' },
  { label: '50 000 – 150 000', min: '50000', max: '150000' },
  { label: '150 000 – 500 000', min: '150000', max: '500000' },
  { label: '> 500 000', min: '500000', max: undefined },
] as const

export const POSTED_WITHIN_OPTIONS = [
  { value: '1', label: '24 h' },
  { value: '7', label: '7 jours' },
  { value: '30', label: '30 jours' },
] as const

/** Brands beyond this count get a search box. */
const BRAND_SEARCH_THRESHOLD = 8

// A compact .input-field for the narrow panel.
const inputClass = 'input-field rounded-lg px-2.5 py-1.5 focus:ring-2'

export function splitList(value: string | undefined): string[] {
  return value ? value.split(',').filter(Boolean) : []
}

function toggleInList(value: string | undefined, item: string): string | undefined {
  const current = splitList(value)
  const next = current.includes(item) ? current.filter((v) => v !== item) : [...current, item]
  return next.length ? next.join(',') : undefined
}

/** Checkbox row shared by brand and attribute facets. */
function CheckOption({
  label,
  count,
  checked,
  onToggle,
}: {
  label: string
  count?: number
  checked: boolean
  onToggle: () => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 py-0.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 accent-primary-600"
      />
      <label htmlFor={id} className="truncate flex-1 cursor-pointer">
        {label}
      </label>
      {count !== undefined && (
        <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums" aria-hidden="true">
          {count}
        </span>
      )}
    </div>
  )
}

/** Toggle chip shared by condition, price presets and publication date. */
function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        pressed
          ? 'bg-primary-600 text-white border-primary-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
          : 'border-gray-900/10 bg-white/60 text-gray-700 hover:border-primary-300 hover:text-primary-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:border-primary-400/40 dark:hover:text-white'
      )}
    >
      {children}
    </button>
  )
}

/** One titled block of the panel, with an optional "Effacer" link. */
function Section({
  title,
  onClear,
  children,
}: {
  title: ReactNode
  onClear?: () => void
  children: ReactNode
}) {
  const { t } = useT()
  return (
    <div className="py-3 border-b border-gray-900/[0.06] dark:border-white/[0.08] last:border-0">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-semibold text-gray-900 dark:text-white">{title}</span>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            {t('catalog.clear')}
          </button>
        )}
      </div>
      {children}
    </div>
  )
}

interface FacetProps {
  option: FilterOption
  selected: string | undefined
  onToggleValue: (raw: string) => void
  onSetValue: (v: string) => void
  onClear: () => void
}

/** Sum of a family's own listings and its sub-categories'. */
export function categoryCount(category: Category, counts: Record<string, number> | undefined): number {
  if (!counts) return 0
  return (counts[category.slug] ?? 0) + (category.children ?? []).reduce((n, c) => n + (counts[c.slug] ?? 0), 0)
}

/** The family a slug belongs to (the family itself or one of its leaves). */
export function findFamily(categories: Category[] | undefined, slug: string | undefined): Category | undefined {
  if (!slug) return undefined
  return categories?.find((f) => f.slug === slug || f.children?.some((c) => c.slug === slug))
}

/**
 * Category tree: families, and under the active family its sub-categories,
 * each with its listing count. Picking a family shows all its products and
 * opens its sub-categories as a second level of filters.
 */
function CategoryFacet({
  categories,
  counts,
  selected,
  onSelect,
}: {
  categories: Category[]
  counts?: Record<string, number>
  selected: string | undefined
  onSelect: (slug: string | undefined) => void
}) {
  const { t } = useT()
  const activeFamily = findFamily(categories, selected)

  const row = (slug: string | undefined, label: string, count: number | undefined, level: 0 | 1) => {
    const active = selected === slug
    return (
      <button
        key={slug ?? 'all'}
        type="button"
        aria-pressed={active}
        onClick={() => onSelect(slug)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
          level === 1 && 'pl-5',
          active
            ? 'bg-primary-500/10 text-primary-800 dark:bg-primary-400/10 dark:text-primary-200 font-semibold'
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-900/[0.04] dark:hover:bg-white/[0.05]',
          count === 0 && !active && 'text-gray-500 dark:text-gray-500'
        )}
      >
        <span className="truncate">{label}</span>
        {count !== undefined && (
          <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums" aria-hidden="true">
            {count}
          </span>
        )}
      </button>
    )
  }

  return (
    <Section title={t('catalog.category')} onClear={selected ? () => onSelect(undefined) : undefined}>
      <div className="space-y-0.5" role="group" aria-label={t('catalog.category')}>
        {row(undefined, t('catalog.allCategories'), undefined, 0)}
        {categories.map((family) => (
          <div key={family.slug}>
            {row(family.slug, family.name, counts ? categoryCount(family, counts) : undefined, 0)}
            {activeFamily?.slug === family.slug &&
              (family.children ?? []).map((leaf) =>
                row(leaf.slug, leaf.name, counts ? counts[leaf.slug] ?? 0 : undefined, 1)
              )}
          </div>
        ))}
      </div>
    </Section>
  )
}

/** Dynamic per-category attribute facet (from the filter-options endpoint). */
function Facet({ option, selected, onToggleValue, onSetValue, onClear }: FacetProps) {
  const current = splitList(selected)

  const chipValues = (() => {
    if (option.value_type === 'boolean') return [true]
    if (option.value_type === 'select' || option.value_type === 'multiselect')
      return option.options.length ? option.options : option.values
    return option.values
  })()
  // Text facets offer the values sellers entered; a search box when none yet.
  const asSearchBox = option.value_type === 'text' && chipValues.length === 0

  return (
    <Section
      title={
        <>
          {option.label}
          {option.unit && <span className="text-gray-500 dark:text-gray-400 font-normal"> ({option.unit})</span>}
        </>
      }
      onClear={selected ? onClear : undefined}
    >
      {asSearchBox ? (
        <input
          type="search"
          value={selected ?? ''}
          onChange={(e) => onSetValue(e.target.value)}
          placeholder={option.label}
          aria-label={option.label}
          className={inputClass}
        />
      ) : (
        <div className="space-y-0.5 max-h-44 overflow-y-auto pr-1">
          {chipValues.map((v) => {
            const raw = String(v)
            const label =
              option.value_type === 'boolean'
                ? 'Oui'
                : option.value_type === 'number' && option.unit
                  ? `${v} ${option.unit}`
                  : raw
            return (
              <CheckOption
                key={raw}
                label={label}
                checked={current.includes(raw)}
                onToggle={() => onToggleValue(raw)}
              />
            )
          })}
        </div>
      )}
    </Section>
  )
}

function BrandFacet({
  brands,
  selected,
  onChange,
}: {
  brands: ProductFacets['brands']
  selected: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const { t } = useT()
  const [search, setSearch] = useState('')
  const current = splitList(selected)
  const needle = search.trim().toLowerCase()
  // Checked brands stay visible whatever the search says.
  const visible = brands.filter(
    (b) => current.includes(b.slug) || !needle || b.name.toLowerCase().includes(needle)
  )

  return (
    <Section title={t('catalog.brand')} onClear={selected ? () => onChange(undefined) : undefined}>
      {brands.length > BRAND_SEARCH_THRESHOLD && (
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('catalog.searchBrand')}
          aria-label={t('catalog.searchBrand')}
          className={cn(inputClass, 'mb-2')}
        />
      )}
      <div className="space-y-0.5 max-h-52 overflow-y-auto pr-1">
        {visible.map((b) => (
          <CheckOption
            key={b.slug}
            label={b.name}
            count={b.count}
            checked={current.includes(b.slug)}
            onToggle={() => onChange(toggleInList(selected, b.slug))}
          />
        ))}
        {visible.length === 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 py-1">{t('catalog.noBrand')}</p>
        )}
      </div>
    </Section>
  )
}

/**
 * Faceted filter panel for the catalog: category, price, condition, brand,
 * location, publication date, photos, then the category's own attribute
 * facets. Controlled: the parent owns `values` (URL-synced in CatalogPage).
 * `categories` and `facets` are optional; their sections hide without them.
 */
export function FilterPanel({
  options,
  values,
  onChange,
  categories,
  facets,
  className,
}: {
  options: FilterOption[]
  values: FilterValues
  onChange: (values: FilterValues) => void
  categories?: Category[]
  facets?: ProductFacets
  className?: string
}) {
  const { t } = useT()
  const cityId = useId()
  const communeId = useId()

  const set = (patch: Partial<FilterValues>) => onChange({ ...values, ...patch })

  const setAttr = (key: string, value: string | null) => {
    const attrs = { ...values.attrs }
    if (value === null || value === '') delete attrs[key]
    else attrs[key] = value
    onChange({ ...values, attrs })
  }

  const conditions = splitList(values.condition)
  const cities = facets?.cities ?? []
  // Keep a city typed in the URL selectable even if no listing has it now.
  const cityChoices =
    values.city && !cities.some((c) => c.name.toLowerCase() === values.city!.toLowerCase())
      ? [...cities, { name: values.city, count: 0 }]
      : cities

  return (
    <div className={className} data-testid="filter-panel">
      {categories && categories.length > 0 && (
        <CategoryFacet
          categories={categories}
          counts={facets?.categories}
          selected={values.category}
          // Attribute facets belong to one category: drop them on change.
          onSelect={(category) => set({ category, attrs: {} })}
        />
      )}

      <Section
        title={t('catalog.price')}
        onClear={
          values.minPrice || values.maxPrice
            ? () => set({ minPrice: undefined, maxPrice: undefined })
            : undefined
        }
      >
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={values.minPrice ?? ''}
            onChange={(e) => set({ minPrice: e.target.value || undefined })}
            className={inputClass}
            aria-label="Prix minimum"
          />
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={values.maxPrice ?? ''}
            onChange={(e) => set({ maxPrice: e.target.value || undefined })}
            className={inputClass}
            aria-label="Prix maximum"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {PRICE_PRESETS.map((p) => {
            const active = values.minPrice === p.min && values.maxPrice === p.max
            return (
              <Chip
                key={p.label}
                pressed={active}
                onClick={() =>
                  set(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: p.min, maxPrice: p.max })
                }
              >
                {p.label}
              </Chip>
            )
          })}
        </div>
      </Section>

      <Section
        title={t('catalog.condition')}
        onClear={values.condition ? () => set({ condition: undefined }) : undefined}
      >
        <div className="flex flex-wrap gap-1.5">
          {CONDITION_OPTIONS.map((c) => (
            <Chip
              key={c.value}
              pressed={conditions.includes(c.value)}
              onClick={() => set({ condition: toggleInList(values.condition, c.value) })}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </Section>

      {facets && facets.brands.length > 0 && (
        <BrandFacet
          brands={facets.brands}
          selected={values.brands}
          onChange={(brands) => set({ brands })}
        />
      )}

      <Section
        title={t('catalog.location')}
        onClear={values.city || values.commune ? () => set({ city: undefined, commune: undefined }) : undefined}
      >
        <div className="space-y-2">
          <label htmlFor={cityId} className="sr-only">
            {t('catalog.city')}
          </label>
          {cityChoices.length > 0 ? (
            <select
              id={cityId}
              value={values.city ?? ''}
              onChange={(e) => set({ city: e.target.value || undefined })}
              className={inputClass}
            >
              <option value="">{t('catalog.allCities')}</option>
              {cityChoices.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.count ? `${c.name} (${c.count})` : c.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={cityId}
              type="search"
              placeholder="Abidjan"
              value={values.city ?? ''}
              onChange={(e) => set({ city: e.target.value || undefined })}
              className={inputClass}
            />
          )}
          <label htmlFor={communeId} className="sr-only">
            {t('catalog.commune')}
          </label>
          <input
            id={communeId}
            type="search"
            placeholder="Cocody, Yopougon…"
            value={values.commune ?? ''}
            onChange={(e) => set({ commune: e.target.value || undefined })}
            className={inputClass}
          />
        </div>
      </Section>

      <Section
        title={t('catalog.postedWithin')}
        onClear={values.postedWithin ? () => set({ postedWithin: undefined }) : undefined}
      >
        <div className="flex flex-wrap gap-1.5">
          {POSTED_WITHIN_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              pressed={values.postedWithin === o.value}
              onClick={() =>
                set({ postedWithin: values.postedWithin === o.value ? undefined : o.value })
              }
            >
              {o.label}
            </Chip>
          ))}
        </div>
      </Section>

      <div className="py-3 border-b border-gray-900/[0.06] dark:border-white/[0.08] last:border-0">
        <CheckOption
          label={t('catalog.withPhotos')}
          checked={!!values.hasImages}
          onToggle={() => set({ hasImages: values.hasImages ? undefined : true })}
        />
      </div>

      {options.map((option) => (
        <Facet
          key={option.key}
          option={option}
          selected={values.attrs[option.key]}
          onToggleValue={(raw) => setAttr(option.key, toggleInList(values.attrs[option.key], raw) ?? null)}
          onSetValue={(v) => setAttr(option.key, v || null)}
          onClear={() => setAttr(option.key, null)}
        />
      ))}
    </div>
  )
}
