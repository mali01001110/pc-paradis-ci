import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import App from './App'
import { I18nProvider } from '@/i18n'
import { CurrencyProvider } from '@/hooks/useCurrency'

/**
 * The URL migration to French paths (docs/seo/keyword-map.md §2.1).
 *
 * Vercel answers the legacy English paths with a real 301; these in-app routes
 * are the fallback for hits that bypass the edge rules. Either way no old URL
 * may dead-end, and `*` must reach the 404 page rather than render blank — an
 * unknown path used to produce an empty white document at HTTP 200.
 */
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ seller: null, isLoading: false }),
}))

vi.mock('@/services/productService', () => ({
  productService: {
    listProducts: vi.fn().mockResolvedValue({ data: { count: 0, results: [] } }),
    getFacets: vi.fn().mockResolvedValue({
      data: { brands: [], cities: [], conditions: [], categories: {} },
    }),
    getProduct: vi.fn().mockResolvedValue({ data: null }),
  },
  categoryService: {
    getTree: vi.fn().mockResolvedValue({ data: [] }),
    getFilterOptions: vi.fn().mockResolvedValue({ data: { filters: [] } }),
  },
}))

function Probe() {
  const location = useLocation()
  return <output data-testid="path">{`${location.pathname}${location.search}`}</output>
}

function Providers({ at, children }: { at: string; children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <I18nProvider>
          <CurrencyProvider>{children}</CurrencyProvider>
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

/** Scoped to its own render so several calls can share one test. */
function landsOn(from: string) {
  const { getByTestId } = render(
    <Providers at={from}>
      <Probe />
      <Routes>
        <Route path="*" element={<App />} />
      </Routes>
    </Providers>
  )
  return getByTestId('path').textContent
}

describe('legacy URL redirects', () => {
  it.each([
    ['/products', '/annonces'],
    ['/sellers', '/vendeurs'],
    ['/shop/boutique-de-lucis', '/boutique/boutique-de-lucis'],
    ['/products/msi-rtx-4070', '/produit/msi-rtx-4070'],
    // The category segment was never validated, so it is simply dropped.
    ['/products/gpu/msi-rtx-4070', '/produit/msi-rtx-4070'],
    ['/products/nimporte-quoi/msi-rtx-4070', '/produit/msi-rtx-4070'],
  ])('%s -> %s', (from, to) => {
    expect(landsOn(from)).toBe(to)
  })

  it('turns ?cat= into the category page', () => {
    expect(landsOn('/products?cat=gpu')).toBe('/categorie/gpu')
  })

  it('keeps the other filters when ?cat= becomes a category page', () => {
    expect(landsOn('/products?cat=gpu&brands=msi')).toBe('/categorie/gpu?brands=msi')
  })

  it('keeps catalogue filters when there is no category', () => {
    expect(landsOn('/products?q=rtx&condition=NEUF')).toBe('/annonces?q=rtx&condition=NEUF')
  })
})

describe('unknown paths', () => {
  it('render the 404 page instead of a blank document', async () => {
    render(
      <Providers at="/ceci-nexiste-pas">
        <App />
      </Providers>
    )
    expect(await screen.findByRole('heading', { name: "Cette page n'existe pas" })).toBeInTheDocument()
  })
})

describe('renamed categories', () => {
  it('keeps the old air-cooling URL working', () => {
    // The slug is the public URL, so renaming it needs a redirect.
    expect(landsOn('/categorie/refroidissement-cpu')).toBe('/categorie/refroidissement-a-air')
  })
})
