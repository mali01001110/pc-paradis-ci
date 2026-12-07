import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Breadcrumbs, type Crumb } from './Breadcrumbs'

/**
 * Listing pages emitted BreadcrumbList JSON-LD while showing no breadcrumb at
 * all, so the structured data described links that did not exist and category
 * pages got no inbound link from the listings under them.
 */
function renderTrail(items: Crumb[]) {
  return render(
    <MemoryRouter>
      <Breadcrumbs items={items} />
    </MemoryRouter>
  )
}

const TRAIL: Crumb[] = [
  { label: 'Accueil', to: '/' },
  { label: 'Catégories', to: '/categories' },
  { label: 'Cartes graphiques', to: '/categorie/gpu' },
  { label: 'MSI RTX 4070' },
]

describe('Breadcrumbs', () => {
  it('renders every ancestor as a real link', () => {
    renderTrail(TRAIL)
    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Catégories' })).toHaveAttribute('href', '/categories')
    expect(screen.getByRole('link', { name: 'Cartes graphiques' })).toHaveAttribute(
      'href',
      '/categorie/gpu'
    )
  })

  it('leaves the current page as text, not a link', () => {
    renderTrail(TRAIL)
    expect(screen.queryByRole('link', { name: 'MSI RTX 4070' })).not.toBeInTheDocument()
    expect(screen.getByText('MSI RTX 4070')).toHaveAttribute('aria-current', 'page')
  })

  it('is a labelled navigation landmark', () => {
    renderTrail(TRAIL)
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" })).toBeInTheDocument()
  })

  it('renders nothing when there is nowhere to go up to', () => {
    const { container } = renderTrail([{ label: 'Accueil' }])
    expect(container).toBeEmptyDOMElement()
  })
})
