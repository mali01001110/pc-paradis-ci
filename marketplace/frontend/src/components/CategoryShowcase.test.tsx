import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CategoryShowcase, catIcon } from './CategoryShowcase'

const childCategorySlugs = [
  'cpu',
  'gpu',
  'carte-mere',
  'ram',
  'stockage',
  'alimentation',
  'boitier',
  'ventilateurs',
  'watercooling',
  'refroidissement-cpu',
  'ecrans',
  'claviers',
  'souris',
  'casques',
  'manettes',
  'volants',
  'joysticks',
  'microphones',
  'webcams',
  'cables',
  'cables-rgb',
  'adaptateurs',
  'accessoires-pc',
  'tables-gaming',
  'chaises-gaming',
  'tapis-de-souris',
  'uc-gamer',
  'laptop-gamer',
  'console-portable',
]

describe('catIcon', () => {
  it('uses a distinct icon for each catalogue child category', () => {
    const fallbackIcon = catIcon('unknown-category')
    const icons = childCategorySlugs.map(catIcon)

    expect(icons).not.toContain(fallbackIcon)
    expect(new Set(icons).size).toBe(childCategorySlugs.length)
  })
})

describe('CategoryShowcase', () => {
  const categories = [
    { id: '1', name: 'Processeurs', slug: 'cpu', parentName: 'Composants Internes' },
    { id: '2', name: 'Cartes graphiques', slug: 'gpu', parentName: 'Composants Internes' },
  ]

  it('renders labelled cards by default', () => {
    render(
      <MemoryRouter>
        <CategoryShowcase categories={categories} />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: /Processeurs/ })).toHaveTextContent('Processeurs')
  })

  it('renders tiles named by the category alone, with the active one marked', () => {
    render(
      <MemoryRouter>
        <CategoryShowcase categories={categories} variant="tile" activeSlug="gpu" />
      </MemoryRouter>
    )

    const cpuLink = screen.getByRole('link', { name: 'Processeurs' })
    const gpuLink = screen.getByRole('link', { name: 'Cartes graphiques' })

    expect(cpuLink).toHaveAttribute('href', '/products?cat=cpu')
    expect(cpuLink).toHaveTextContent('Processeurs')
    expect(cpuLink.querySelector('svg')).toBeInTheDocument()
    expect(gpuLink).toHaveAttribute('aria-current', 'page')
    expect(cpuLink).not.toHaveAttribute('aria-current')
  })

  it('shows a spec hint under known tiles only, outside the accessible name', () => {
    render(
      <MemoryRouter>
        <CategoryShowcase
          categories={[...categories, { id: '3', name: 'Nouveautés', slug: 'nouveautes', parentName: '' }]}
          variant="tile"
        />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: 'Processeurs' })).toHaveTextContent('Intel · AMD')
    expect(screen.getByRole('link', { name: 'Nouveautés' })).toHaveTextContent(/^Nouveautés$/)
  })
})
