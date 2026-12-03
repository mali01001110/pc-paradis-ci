import { describe, it, expect } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { FilterPanel, type FilterValues } from './FilterPanel'
import type { Category, FilterOption, ProductFacets } from '@/types/product'
import { I18nProvider } from '@/i18n'

const OPTIONS: FilterOption[] = [
  {
    key: 'vram',
    label: 'VRAM',
    value_type: 'number',
    unit: 'GB',
    options: [],
    values: [8, 12, 16],
  },
  {
    key: 'vram_type',
    label: 'Type de VRAM',
    value_type: 'select',
    unit: '',
    options: ['GDDR6', 'GDDR6X'],
    values: ['GDDR6'],
  },
  {
    key: 'note',
    label: 'Note',
    value_type: 'text',
    unit: '',
    options: [],
    values: [],
  },
]

const TREE: Category[] = [
  {
    id: 'f1', name: 'Composants Internes', slug: 'composants-internes', parent: null,
    description: '', icon: '', sort_order: 0,
    children: [
      { id: 'c1', name: 'Processeurs', slug: 'cpu', parent: 'f1', description: '', icon: '', sort_order: 0 },
      { id: 'c2', name: 'Cartes graphiques', slug: 'gpu', parent: 'f1', description: '', icon: '', sort_order: 1 },
    ],
  },
  { id: 'f2', name: 'Accessoires', slug: 'accessoires', parent: null, description: '', icon: '', sort_order: 1, children: [] },
]

const FACETS: ProductFacets = {
  brands: Array.from({ length: 10 }, (_, i) => ({ slug: `brand-${i}`, name: `Brand ${i}`, count: i + 1 })),
  cities: [{ name: 'Abidjan', count: 4 }, { name: 'Bouake', count: 1 }],
  conditions: [],
  categories: { cpu: 3, gpu: 5 },
}

let lastValues: FilterValues = { attrs: {} }

function Panel({
  options,
  initial,
  categories,
  facets,
}: {
  options: FilterOption[]
  initial?: FilterValues
  categories?: Category[]
  facets?: ProductFacets
}) {
  const [values, setValues] = useState<FilterValues>(initial ?? { attrs: {} })
  return (
    <FilterPanel
      options={options}
      values={values}
      categories={categories}
      facets={facets}
      onChange={(v) => {
        lastValues = v
        setValues(v)
      }}
    />
  )
}

function renderPanel(
  options: FilterOption[],
  initial?: FilterValues,
  extra: { categories?: Category[]; facets?: ProductFacets } = {}
) {
  return render(
    <I18nProvider>
      <Panel options={options} initial={initial} {...extra} />
    </I18nProvider>
  )
}

describe('FilterPanel', () => {
  it('renders static price and condition facets', () => {
    renderPanel([])
    expect(screen.getByLabelText('Prix minimum')).toBeInTheDocument()
    expect(screen.getByLabelText('Prix maximum')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Neuf' })).toBeInTheDocument()
  })

  it('renders number facet chips with unit and facet label', () => {
    renderPanel(OPTIONS)
    expect(screen.getByText('VRAM')).toBeInTheDocument()
    expect(screen.getByText('(GB)')).toBeInTheDocument()
    expect(screen.getByLabelText('8 GB')).toBeInTheDocument()
    expect(screen.getByLabelText('16 GB')).toBeInTheDocument()
  })

  it('toggles two number values into an OR selection', () => {
    renderPanel(OPTIONS)
    fireEvent.click(screen.getByLabelText('8 GB'))
    fireEvent.click(screen.getByLabelText('12 GB'))
    expect(screen.getByLabelText('8 GB')).toBeChecked()
    expect(screen.getByLabelText('12 GB')).toBeChecked()
    expect(screen.getByLabelText('16 GB')).not.toBeChecked()
  })

  it('untoggles a value while keeping the other', () => {
    renderPanel(OPTIONS, { attrs: { vram: '8,12' } })
    fireEvent.click(screen.getByLabelText('8 GB'))
    expect(screen.getByLabelText('8 GB')).not.toBeChecked()
    expect(screen.getByLabelText('12 GB')).toBeChecked()
  })

  it('text facet accepts typed input', () => {
    renderPanel(OPTIONS)
    const input = screen.getByPlaceholderText('Note')
    fireEvent.change(input, { target: { value: 'palit' } })
    expect(input).toHaveValue('palit')
  })

  it('select facet shows static options', () => {
    renderPanel(OPTIONS)
    expect(screen.getByLabelText('GDDR6X')).toBeInTheDocument()
    expect(screen.getByLabelText('GDDR6')).toBeInTheDocument()
  })

  it('condition chips toggle on and off', () => {
    renderPanel([])
    const chip = screen.getByRole('button', { name: 'Occasion' })
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'false')
  })

  it('condition chips allow several values', () => {
    renderPanel([])
    fireEvent.click(screen.getByRole('button', { name: 'Neuf' }))
    fireEvent.click(screen.getByRole('button', { name: 'Occasion' }))
    expect(lastValues.condition).toBe('NEUF,OCCASION')
  })

  it('price presets fill min and max', () => {
    renderPanel([])
    fireEvent.click(screen.getByRole('button', { name: '50 000 – 150 000' }))
    expect(screen.getByLabelText('Prix minimum')).toHaveValue(50000)
    expect(screen.getByLabelText('Prix maximum')).toHaveValue(150000)
  })

  it('category tree opens the sub-categories of the picked family, with counts', () => {
    renderPanel([], undefined, { categories: TREE, facets: FACETS })
    expect(screen.queryByRole('button', { name: /^Processeurs/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Composants Internes/ }))
    expect(lastValues.category).toBe('composants-internes')
    expect(screen.getByRole('button', { name: /^Composants Internes/ })).toHaveTextContent('8')
    const leaf = screen.getByRole('button', { name: /^Cartes graphiques/ })
    expect(leaf).toHaveTextContent('5')
    fireEvent.click(leaf)
    expect(lastValues.category).toBe('gpu')
  })

  it('changing category drops attribute filters of the previous one', () => {
    renderPanel(OPTIONS, { attrs: { vram: '8' }, category: 'gpu' }, { categories: TREE, facets: FACETS })
    fireEvent.click(screen.getByRole('button', { name: /^Processeurs/ }))
    expect(lastValues).toMatchObject({ category: 'cpu', attrs: {} })
  })

  it('brand facet filters the list by search and selects several brands', () => {
    renderPanel([], undefined, { facets: FACETS })
    fireEvent.change(screen.getByLabelText('Rechercher une marque'), { target: { value: 'brand 3' } })
    expect(screen.getByLabelText('Brand 3')).toBeInTheDocument()
    expect(screen.queryByLabelText('Brand 4')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Brand 3'))
    fireEvent.change(screen.getByLabelText('Rechercher une marque'), { target: { value: '' } })
    fireEvent.click(screen.getByLabelText('Brand 4'))
    expect(lastValues.brands).toBe('brand-3,brand-4')
  })

  it('city is chosen from the cities that have listings', () => {
    renderPanel([], undefined, { facets: FACETS })
    fireEvent.change(screen.getByLabelText('Ville'), { target: { value: 'Bouake' } })
    expect(lastValues.city).toBe('Bouake')
  })

  it('publication date and photo filters', () => {
    renderPanel([])
    fireEvent.click(screen.getByRole('button', { name: '7 jours' }))
    expect(lastValues.postedWithin).toBe('7')
    fireEvent.click(screen.getByLabelText('Avec photos uniquement'))
    expect(lastValues.hasImages).toBe(true)
  })

  it('boolean facet is a single "Oui" checkbox', () => {
    renderPanel([
      { key: 'ray_tracing', label: 'Ray tracing', value_type: 'boolean', unit: '', options: [], values: [true] },
    ])
    fireEvent.click(screen.getByLabelText('Oui'))
    expect(lastValues.attrs).toEqual({ ray_tracing: 'true' })
  })

  it('text facet with observed values offers checkboxes', () => {
    renderPanel([
      { key: 'chipset', label: 'Chipset', value_type: 'text', unit: '', options: [], values: ['B650', 'X670E'] },
    ])
    fireEvent.click(screen.getByLabelText('B650'))
    fireEvent.click(screen.getByLabelText('X670E'))
    expect(lastValues.attrs).toEqual({ chipset: 'B650,X670E' })
  })
})
