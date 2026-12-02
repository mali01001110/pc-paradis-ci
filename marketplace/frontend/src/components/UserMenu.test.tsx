import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import UserMenu, { sellerDisplayName } from './UserMenu'
import type { Seller } from '@/types/auth'

const seller: Seller = {
  id: '1',
  email: 'ama@example.ci',
  first_name: 'Ama',
  last_name: 'Kouassi',
  business_name: 'Ama Tech',
  phone: '',
  whatsapp: '',
  status: 'ACTIVE',
  mfa_enabled: false,
  is_staff: false,
  created_at: '2026-12-01T00:00:00Z',
}

function renderMenu(overrides: Partial<Seller> = {}, onLogout = vi.fn()) {
  render(
    <MemoryRouter>
      <UserMenu seller={{ ...seller, ...overrides }} onLogout={onLogout} />
    </MemoryRouter>,
  )
  return { onLogout, trigger: screen.getByRole('button', { name: /compte de/i }) }
}

describe('UserMenu', () => {
  it('shows the seller initials in a closed account button', () => {
    const { trigger } = renderMenu()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveTextContent('AK')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('shows the profile photo when the seller has one', () => {
    renderMenu({ profile: { photo: '/media/me.jpg', description: '', city: '', commune: '', location: '' } })
    expect(screen.getByRole('img', { name: 'Ama Kouassi' })).toHaveAttribute('src', '/media/me.jpg')
  })

  it('opens a menu linking to the seller profile and dashboard', () => {
    const { trigger } = renderMenu()
    fireEvent.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu')).toHaveTextContent('ama@example.ci')
    expect(screen.getByRole('menuitem', { name: /mon profil vendeur/i })).toHaveAttribute('href', '/seller/profile')
    expect(screen.getByRole('menuitem', { name: /mon espace/i })).toHaveAttribute('href', '/seller')
  })

  it('closes after choosing the profile link', () => {
    const { trigger } = renderMenu()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('menuitem', { name: /mon profil vendeur/i }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('logs out from the menu', () => {
    const { trigger, onLogout } = renderMenu()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('menuitem', { name: /déconnexion/i }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('closes with Escape and on outside click', () => {
    const { trigger } = renderMenu()
    fireEvent.click(trigger)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('falls back to business name, then email, for the display name', () => {
    expect(sellerDisplayName({ ...seller, first_name: '', last_name: '' })).toBe('Ama Tech')
    expect(sellerDisplayName({ ...seller, first_name: '', last_name: '', business_name: '' })).toBe('ama@example.ci')
  })
})
