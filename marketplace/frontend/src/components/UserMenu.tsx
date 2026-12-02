import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, LayoutDashboard, LogOut, User } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import type { Seller } from '@/types/auth'

interface UserMenuProps {
  seller: Seller
  onLogout: () => void
}

/** Display name: "Prénom Nom", else business name, else email. */
export function sellerDisplayName(seller: Seller): string {
  const fullName = [seller.first_name, seller.last_name].filter(Boolean).join(' ').trim()
  return fullName || seller.business_name || seller.email
}

const ITEM_CLASS =
  'flex w-full items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:bg-gray-100 dark:focus:bg-gray-800 focus:outline-none rounded-lg'

export default function UserMenu({ seller, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const name = sellerDisplayName(seller)
  const photo = seller.profile?.photo || seller.profile?.logo || null

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Compte de ${name}`}
        title={name}
        className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <Avatar src={photo} name={name} size="sm" className="ring-2 ring-primary-100 dark:ring-primary-900/60" />
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-gray-500 dark:text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Menu du compte"
          className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#160f2b] shadow-lg p-1.5 z-50"
        >
          <div className="flex items-center gap-3 px-3 py-2.5 mb-1 border-b border-gray-100 dark:border-gray-800">
            <Avatar src={photo} name={name} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{seller.email}</p>
            </div>
          </div>
          <Link to="/seller/profile" role="menuitem" onClick={close} className={ITEM_CLASS}>
            <User size={16} aria-hidden="true" /> Mon profil vendeur
          </Link>
          <Link to="/seller" role="menuitem" onClick={close} className={ITEM_CLASS}>
            <LayoutDashboard size={16} aria-hidden="true" /> Mon espace
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close()
              onLogout()
            }}
            className={`${ITEM_CLASS} text-red-600 dark:text-red-400`}
          >
            <LogOut size={16} aria-hidden="true" /> Déconnexion
          </button>
        </div>
      )}
    </div>
  )
}
