import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import CatalogPage from './CatalogPage'
import CategoryPage from './CategoryPage'
import type { Product } from '@/types/product'
import { I18nProvider } from '@/i18n'
import { CurrencyProvider } from '@/hooks/useCurrency'

vi.mock('@/services/productService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/productService')>()
  return {
    ...actual,
    productService: {
      ...actual.productService,
      listProducts: vi.fn(),
      getFacets: vi.fn().mockResolvedValue({
        data: {
          brands: [
            { slug: 'msi', name: 'MSI', count: 2 },
            { slug: 'asus', name: 'ASUS', count: 1 },
          ],
          cities: [{ name: 'Abidjan', count: 3 }],
          conditions: [{ value: 'OCCASION', count: 3 }],
          categories: { cpu: 1, gpu: 2 },
        },
      }),
    },
    categoryService: {
      ...actual.categoryService,
      getTree: vi.fn().mockResolvedValue({
        data: [
          {
            id: 'f1',
            name: 'Composants Internes',
            slug: 'composants-internes',
            parent: null,
            description: '',
            icon: 'cpu',
            sort_order: 0,
            children: [
              { id: 'c1', name: 'Processeurs', slug: 'cpu', parent: 'f1', description: '', icon: '', sort_order: 0 },
              {
                id: 'c2',
                name: 'Cartes graphiques',
                slug: 'gpu',
                parent: 'f1',
                description: 'Cartes graphiques NVIDIA et AMD en Côte d’Ivoire.',
                guide: 'Vérifiez la compatibilité avec votre alimentation.',
                icon: '',
                sort_order: 1,
              },
            ],
          },
          {
            id: 'f2',
            name: 'Accessoires',
            slug: 'accessoires',
            parent: null,
            description: '',
            icon: 'package',
            sort_order: 1,
            children: [],
          },
        ],
      }),
      getFilterOptions: vi.fn().mockResolvedValue({
        data: {
          category: 'gpu',
          filters: [
            {
              key: 'vram',
              label: 'VRAM',
              value_type: 'number',
              unit: 'GB',
              options: [],
              values: [8, 12],
            },
          ],
        },
      }),
    },
  }
})

import { productService } from '@/services/productService'

const MOCKED_LIST = vi.mocked(productService.listProducts)

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    slug: 'rtx-4070',
    title: 'RTX 4070 Super',
    model: '4070 Super',
    description: 'Carte graphique',
    price: 450000,
    currency: 'FCFA',
    condition: 'OCCASION',
    condition_display: 'Occasion',
    status: 'AVAILABLE',
    status_display: 'Disponible',
    city: 'Abidjan',
    commune: 'Cocody',
    phone: '+2250708091011',
    whatsapp: '+2250708091011',
    views_count: 3,
    images: [],
    attributes: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  } as Product
}

function listResponse(results: Product[], count = results.length) {
  return {
    data: { count, next: null, previous: null, results },
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as never,
  }
}

function renderAt(path: string): ReactElement {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <I18nProvider>
          <CurrencyProvider>
            <Routes>
              <Route path="/annonces" element={<CatalogPage />} />
              <Route path="/categorie/:slug" element={<CategoryPage />} />
            </Routes>
          </CurrencyProvider>
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('CatalogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    MOCKED_LIST.mockResolvedValue(listResponse([makeProduct()], 1))
  })

  it('renders the catalog title and product grid', async () => {
    render(renderAt('/annonces'))
    expect(await screen.findByTestId('catalog-grid')).toBeInTheDocument()
    expect(await screen.findByText('RTX 4070 Super')).toBeInTheDocument()
    expect(screen.getByText('1 produit')).toBeInTheDocument()
  })

  it('sends category param from URL to listProducts', async () => {
    render(renderAt('/categorie/gpu'))
    await screen.findByTestId('catalog-grid')
    await waitFor(() => {
      expect(MOCKED_LIST).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'gpu' })
      )
    })
  })

  it('converts attr_* URL params into listProducts params', async () => {
    render(renderAt('/categorie/gpu?attr_vram=8,12'))
    await screen.findByTestId('catalog-grid')
    await waitFor(() => {
      expect(MOCKED_LIST).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'gpu',
          attr_vram: '8,12',
        })
      )
    })
  })

  it('shows the empty state when no results', async () => {
    MOCKED_LIST.mockResolvedValue(listResponse([]))
    render(renderAt('/annonces'))
    expect(await screen.findByTestId('catalog-empty')).toBeInTheDocument()
  })

  it('fetches filter options for the active category', async () => {
    render(renderAt('/categorie/gpu'))
    await screen.findByTestId('catalog-grid')
    await waitFor(() => {
      expect(screen.getByText('VRAM')).toBeInTheDocument()
    })
  })

  it('shows families as quick chips, then the sub-categories of the picked family', async () => {
    render(renderAt('/annonces'))
    const chips = await screen.findByTestId('subcategory-chips')
    await waitFor(() => expect(chips).toHaveTextContent('Composants Internes'))
    expect(chips).toHaveTextContent('Accessoires')

    fireEvent.click(await screen.findByRole('link', { name: /^Composants Internes 3$/ }))
    await waitFor(() => expect(screen.getByTestId('subcategory-chips')).toHaveTextContent('Processeurs'))
    expect(screen.getByTestId('subcategory-chips')).toHaveTextContent('Cartes graphiques')
    await waitFor(() =>
      expect(MOCKED_LIST).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'composants-internes' }))
    )
  })

  it('sends selected brands as brand_slug and lists them as active filters', async () => {
    render(renderAt('/annonces?brands=msi,asus'))
    await screen.findByTestId('catalog-grid')
    await waitFor(() =>
      expect(MOCKED_LIST).toHaveBeenCalledWith(expect.objectContaining({ brand_slug: 'msi,asus' }))
    )
    const active = await screen.findByTestId('active-filters')
    await waitFor(() => expect(active).toHaveTextContent('MSI'))
    expect(active).toHaveTextContent('ASUS')
  })

  it('maps condition, location, date and photo params to the API', async () => {
    render(renderAt('/annonces?condition=NEUF,OCCASION&city=Abidjan&posted_within=7&has_images=true'))
    await screen.findByTestId('catalog-grid')
    await waitFor(() =>
      expect(MOCKED_LIST).toHaveBeenCalledWith(
        expect.objectContaining({
          condition: 'NEUF,OCCASION',
          city: 'Abidjan',
          posted_within: '7',
          has_images: 'true',
        })
      )
    )
  })

  it('clears every filter but keeps the search text', async () => {
    render(renderAt('/annonces?q=rtx&cat=gpu&brands=msi&min_price=1000'))
    await screen.findByTestId('active-filters')
    fireEvent.click(screen.getAllByRole('button', { name: 'Tout effacer' })[0])
    await waitFor(() => expect(screen.queryByTestId('active-filters')).not.toBeInTheDocument())
    expect(MOCKED_LIST).toHaveBeenLastCalledWith({ page: '1', ordering: '-created_at', q: 'rtx' })
  })

  it('keeps the category when clearing filters on a category page', async () => {
    // The category is the page's address there, not a removable filter.
    render(renderAt('/categorie/gpu?brands=msi&min_price=1000'))
    await screen.findByTestId('active-filters')
    fireEvent.click(screen.getAllByRole('button', { name: 'Tout effacer' })[0])
    await waitFor(() =>
      expect(MOCKED_LIST).toHaveBeenLastCalledWith({
        page: '1',
        ordering: '-created_at',
        category: 'gpu',
      })
    )
  })

  it('shows the category intro above the grid and the guide below it', async () => {
    // Both come from the Category row, written in the Django admin.
    render(renderAt('/categorie/gpu'))
    await screen.findByTestId('catalog-grid')
    expect(screen.getByText('Cartes graphiques NVIDIA et AMD en Côte d’Ivoire.')).toBeInTheDocument()
    expect(screen.getByText('Vérifiez la compatibilité avec votre alimentation.')).toBeInTheDocument()
  })

  it('renders no editorial block for a category with no copy written', async () => {
    render(renderAt('/categorie/cpu'))
    await screen.findByTestId('catalog-grid')
    expect(screen.queryByRole('heading', { name: /Bien choisir/ })).not.toBeInTheDocument()
  })

  it('walks family then leaf in the breadcrumb', async () => {
    render(renderAt('/categorie/gpu'))
    await screen.findByTestId('catalog-grid')
    const trail = screen.getByRole('navigation', { name: "Fil d'Ariane" })
    expect(within(trail).getByRole('link', { name: 'Accueil' })).toHaveAttribute('href', '/')
    expect(within(trail).getByRole('link', { name: 'Composants Internes' })).toHaveAttribute(
      'href',
      '/categorie/composants-internes'
    )
  })

  it('links the sibling categories of the active family', async () => {
    render(renderAt('/categorie/gpu'))
    await screen.findByTestId('catalog-grid')
    const siblings = screen.getByRole('navigation', { name: /Autres catégories/ })
    expect(within(siblings).getByRole('link', { name: 'Processeurs' })).toHaveAttribute(
      'href',
      '/categorie/cpu'
    )
    // The category you are already on is not offered as a sibling.
    expect(within(siblings).queryByRole('link', { name: 'Cartes graphiques' })).not.toBeInTheDocument()
  })
})
