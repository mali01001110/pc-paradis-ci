import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Moon, Sun, Menu, X, LayoutDashboard } from 'lucide-react'
import { useEffect, useState } from 'react'
import CategoryMegaMenu from '@/components/ui/CategoryMegaMenu'
import UserMenu from '@/components/UserMenu'

const MOBILE_LINK =
  'block rounded-lg px-2 py-3 text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800'

export default function MainLayout() {
  const { seller, logoutMutation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  )
  const [menuOpen, setMenuOpen] = useState(false)

  // Close the mobile menu after any navigation (category links only change
  // the query string, so key on the whole location).
  useEffect(() => {
    setMenuOpen(false)
  }, [location.key])

  // While the mobile menu is open: lock page scroll, close on Escape, and
  // close if the window grows past the breakpoint where the menu is hidden.
  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    desktop.addEventListener('change', onResize)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', onResize)
    }
  }, [menuOpen])

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark', !dark)
    setDark(!dark)
  }

  const handleLogout = () => {
    const refresh = localStorage.getItem('refresh_token')
    if (refresh) logoutMutation.mutate(refresh)
    else navigate('/')
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f0a1e] transition-colors">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-[#0f0a1e]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between gap-2 h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <img
                src="/siteicon.png"
                alt="PC Paradis"
                width={36}
                height={36}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex-shrink-0"
              />
              <span className="font-display font-bold text-base sm:text-lg text-gray-900 dark:text-white whitespace-nowrap">
                PC <span className="text-primary-600">Paradis</span>
              </span>
            </Link>

            {/* Desktop nav */}
            <CategoryMegaMenu />

            {/* Right side */}
            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
              <button
                onClick={toggleDark}
                className="p-2.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
                aria-label={dark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              {seller ? (
                <UserMenu seller={seller} onLogout={handleLogout} />
              ) : (
                <>
                  <Link to="/auth/login" className="hidden sm:inline-flex btn-primary text-sm py-2 px-4">
                    Connexion
                  </Link>
                  <Link to="/auth/register" className="btn-primary text-sm py-2 px-3 sm:px-4 whitespace-nowrap">
                    {/* Short label on phones and in the tight lg range where the category nav appears. */}
                    <span className="sm:hidden lg:inline xl:hidden">Vendre</span>
                    <span className="hidden sm:inline lg:hidden xl:inline">Vendre gratuitement</span>
                  </Link>
                </>
              )}

              <button
                type="button"
                className="lg:hidden p-2.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Menu mobile"
            className="lg:hidden border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f0a1e] px-4 pt-2 pb-6 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain"
          >
            <div className="max-w-7xl mx-auto">
              <Link to="/products" className={MOBILE_LINK}>
                Explorer les annonces
              </Link>
              <Link to="/categories" className={MOBILE_LINK}>
                Catégories
              </Link>
              {seller && (
                <Link to="/seller" className={`${MOBILE_LINK} flex items-center gap-2`}>
                  <LayoutDashboard size={16} aria-hidden="true" /> Mon espace
                </Link>
              )}
              <div className="mt-2 border-t border-gray-100 dark:border-gray-800">
                <CategoryMegaMenu isMobile />
              </div>
              {!seller && (
                <div className="pt-4 grid grid-cols-2 gap-2">
                  <Link to="/auth/login" className="btn-secondary text-sm py-2.5">
                    Connexion
                  </Link>
                  <Link to="/auth/register" className="btn-primary text-sm py-2.5">
                    Vendre gratuitement
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Page content */}
      <main>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-gray-800 mt-12 sm:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <img
                  src="/siteicon.png"
                  alt=""
                  aria-hidden="true"
                  width={32}
                  height={32}
                  loading="lazy"
                  className="w-8 h-8 rounded-lg object-cover"
                />
                <span className="font-display font-bold text-gray-900 dark:text-white">
PC <span className="text-primary-600">Paradis</span>
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                La marketplace référence pour le hardware PC et gaming en Côte d'Ivoire. Gratuit pour les vendeurs.
              </p>
            </div>
            <div className="text-sm">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Compte</h4>
                <ul>
                  <li><Link to="/auth/register" className="inline-block py-1.5 text-gray-500 dark:text-gray-400 hover:text-primary-600">Créer un espace</Link></li>
                  <li><Link to="/auth/login" className="inline-block py-1.5 text-gray-500 dark:text-gray-400 hover:text-primary-600">Connexion</Link></li>
                  <li><Link to="/seller" className="inline-block py-1.5 text-gray-500 dark:text-gray-400 hover:text-primary-600">Mon espace</Link></li>
                </ul>
              </div>
          </div>
          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 text-center text-sm text-gray-400">
            © 2026 — mali01001110
          </div>
        </div>
      </footer>
    </div>
  )
}
