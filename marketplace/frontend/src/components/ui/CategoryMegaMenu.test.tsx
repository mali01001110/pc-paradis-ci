import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ReactElement } from 'react'
import CategoryMegaMenu from './CategoryMegaMenu'
import { I18nProvider } from '@/i18n'

function renderMenu(ui: ReactElement) {
  return render(
    <I18nProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </I18nProvider>
  )
}

describe('CategoryMegaMenu', () => {
  it('links desktop family headers to its category page', () => {
    renderMenu(<CategoryMegaMenu />)

    expect(screen.getByRole('link', { name: 'Composants Internes' })).toHaveAttribute(
      'href',
      '/categorie/composants-internes'
    )
    expect(screen.getByRole('link', { name: 'Accessoires' })).toHaveAttribute(
      'href',
      '/categorie/accessoires'
    )
    expect(screen.getByRole('link', { name: 'PC Complets' })).toHaveAttribute(
      'href',
      '/categorie/pc-complets'
    )
  })

  it('lists the PC Complets subcategories', () => {
    renderMenu(<CategoryMegaMenu />)

    fireEvent.mouseEnter(screen.getByRole('link', { name: 'PC Complets' }).parentElement!)

    expect(screen.getByRole('link', { name: 'UC Gamer' })).toHaveAttribute('href', '/categorie/uc-gamer')
    expect(screen.getByRole('link', { name: 'Laptop Gamer' })).toHaveAttribute('href', '/categorie/laptop-gamer')
    expect(screen.getByRole('link', { name: 'Console Portable' })).toHaveAttribute(
      'href',
      '/categorie/console-portable'
    )
  })

  it('links desktop subcategory items to its category page', () => {
    renderMenu(<CategoryMegaMenu />)

    fireEvent.mouseEnter(screen.getByRole('link', { name: 'Composants Internes' }).parentElement!)

    expect(screen.getByRole('link', { name: 'Processeurs' })).toHaveAttribute('href', '/categorie/cpu')
    expect(screen.getByRole('link', { name: 'Cartes Graphiques' })).toHaveAttribute('href', '/categorie/gpu')
  })

  it('links mobile subcategory items to its category page', () => {
    renderMenu(<CategoryMegaMenu isMobile />)

    fireEvent.click(screen.getByRole('button', { name: 'Composants Internes' }))

    expect(screen.getByRole('link', { name: 'Processeurs' })).toHaveAttribute('href', '/categorie/cpu')

    fireEvent.click(screen.getByRole('button', { name: 'Accessoires' }))
    expect(screen.getByRole('link', { name: 'Câbles & Adaptateurs' })).toHaveAttribute(
      'href',
      '/categorie/cables'
    )
  })
})
