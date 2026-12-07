import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Moon, Sun, Menu, X, LayoutDashboard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { categoryService } from '@/services/productService'
import CategoryMegaMenu from '@/components/ui/CategoryMegaMenu'
import UserMenu from '@/components/UserMenu'
import { NightHeroContext } from '@/hooks/useNightHero'
import { useThemeColor } from '@/hooks/useThemeColor'
import { cn } from '@/lib/utils'
import { routes } from '@/lib/routes'

// The night bands' background colour (page heroes, footer).
const NIGHT_THEME_COLOR = '#02000f'

// Height of the sticky header: h-16 plus its 1px bottom border.
const HEADER_HEIGHT = 65

const MOBILE_LINK =
  'block rounded-lg px-2 py-3 text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-900/[0.04] dark:hover:bg-white/[0.06]'

const ICON_BUTTON =
  'p-2.5 rounded-xl text-gray-500 hover:bg-gray-900/[0.05] hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

const FOOTER_LINK =
  'inline-block py-1.5 text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 rounded'

export default function MainLayout() {
  const { seller, logoutMutation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Already fetched by the mega-menu; react-query serves it from cache, so the
  // footer category links cost no extra request.
  const { data: categoryTree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
    staleTime: 1000 * 60 * 60 * 24,
  })
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  )
  const [menuOpen, setMenuOpen] = useState(false)
  // Most pages open on a dark band (the homepage hero, the inner pages'
  // PageHero, the sign-in pages). The band registers itself here; while it is
  // under the header, the header is night glass whatever the theme (and so is
  // the browser chrome on phones). Past it, the header turns back to the
  // theme's own glass, so a light page never gets a dark bar over white
  // content.
  const isHome = location.pathname === '/'
  const [nightHero, setNightHero] = useState<HTMLElement | null>(null)
  const [heroUnderHeader, setHeroUnderHeader] = useState(true)
  const nightHeader = nightHero !== null && heroUnderHeader
  // Pages that end on a night band run straight into the night footer.
  const flushFooter = isHome || location.pathname.startsWith('/auth/')

  useEffect(() => {
    if (!nightHero || typeof IntersectionObserver === 'undefined') return
    // Watch the viewport below the header's midline: the header switches when
    // the band's bottom edge crosses it, so each glass always sits on mostly
    // its own kind of background while the edge passes under the header.
    const observer = new IntersectionObserver(([entry]) => setHeroUnderHeader(entry.isIntersecting), {
      rootMargin: `-${Math.round(HEADER_HEIGHT / 2)}px 0px 0px 0px`,
    })
    observer.observe(nightHero)
    return () => {
      observer.disconnect()
      setHeroUnderHeader(true)
    }
  }, [nightHero])

  useThemeColor(nightHeader ? NIGHT_THEME_COLOR : null)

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
    <NightHeroContext.Provider value={setNightHero}>
    {/* `isolate` keeps the fixed aurora below behind the content but above
        this element's own background. */}
    <div className="relative isolate min-h-screen bg-white dark:bg-[#0f0a1e] transition-colors">
      {/* The homepage draws its own aurora behind its light sections. */}
      {!isHome && (
        <div aria-hidden="true" className="site-aurora pointer-events-none fixed inset-0 -z-10" />
      )}

      {/* Navbar */}
      <header
        className={cn(
          'sticky top-0 z-50 border-b',
          nightHeader
            ? // Night glass over a dark band: the band blurs behind it as it
              // scrolls. `dark` switches the header's own dark: styles on,
              // light theme or not.
              'dark border-white/[0.08] bg-[#02000f]/60 backdrop-blur-xl backdrop-saturate-150'
            : // Frosted glass in the page's own theme.
              'border-gray-900/[0.06] bg-white/70 shadow-[0_10px_30px_-20px_rgba(46,16,101,0.25)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.06] dark:bg-[#0f0a1e]/70 dark:shadow-[0_10px_30px_-20px_rgba(0,0,0,0.8)]'
        )}
      >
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
                PC <span className="text-primary-600 dark:text-primary-400">Paradis</span>
              </span>
            </Link>

            {/* Desktop nav */}
            <CategoryMegaMenu />

            {/* Right side */}
            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
              <button
                onClick={toggleDark}
                className={ICON_BUTTON}
                aria-label={dark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              {seller ? (
                <UserMenu seller={seller} onLogout={handleLogout} />
              ) : (
                <>
                  <Link
                    to="/auth/login"
                    className="hidden sm:inline-flex items-center rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-900/[0.05] dark:text-gray-200 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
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
                className={cn('lg:hidden', ICON_BUTTON)}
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
            // Part of the header's glass (a nested backdrop blur would only see
            // the header), so it just needs a near-opaque tint to stay legible.
            className="lg:hidden border-t border-gray-900/[0.06] dark:border-white/[0.08] bg-white/90 dark:bg-[#0f0a1e]/90 px-4 pt-2 pb-6 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain"
          >
            <div className="max-w-7xl mx-auto">
              <Link to={routes.catalogue} className={MOBILE_LINK}>
                Explorer les annonces
              </Link>
              <Link to={routes.categories} className={MOBILE_LINK}>
                Catégories
              </Link>
              <Link to={routes.sellers} className={MOBILE_LINK}>
                Vendeurs
              </Link>
              <Link to={routes.sell} className={MOBILE_LINK}>
                Vendre sur PC Paradis
              </Link>
              {seller && (
                <Link to="/seller" className={`${MOBILE_LINK} flex items-center gap-2`}>
                  <LayoutDashboard size={16} aria-hidden="true" /> Mon espace
                </Link>
              )}
              <div className="mt-2 border-t border-gray-900/[0.06] dark:border-white/[0.08]">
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

      {/* Footer: a night band, closing the page the way the hero opens it. */}
      <footer
        className={cn(
          'relative isolate overflow-hidden bg-[#02000f] text-white',
          !flushFooter && 'mt-16 sm:mt-24'
        )}
      >
        <div aria-hidden="true" className="home-horizon top-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_90%_at_50%_0%,rgba(124,58,237,0.16),transparent_70%)]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8 sm:pt-14">
          <div className="flex flex-col md:flex-row justify-between gap-10">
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
                <span className="font-display font-bold text-white">
                  PC <span className="text-primary-300">Paradis</span>
                </span>
              </div>
              <p className="text-sm leading-relaxed text-white/60 max-w-xs text-pretty">
                La marketplace référence pour le hardware PC et gaming en Côte d'Ivoire. Gratuit pour les vendeurs.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-16 gap-y-8 text-sm sm:grid-cols-3">
              <nav aria-labelledby="footer-categories">
                <h2 id="footer-categories" className="font-semibold text-white mb-2">
                  Catégories
                </h2>
                <ul>
                  {(categoryTree ?? []).map((family) => (
                    <li key={family.slug}>
                      <Link to={routes.category(family.slug)} className={FOOTER_LINK}>
                        {family.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav aria-labelledby="footer-explore">
                <h2 id="footer-explore" className="font-semibold text-white mb-2">
                  Explorer
                </h2>
                <ul>
                  <li><Link to={routes.catalogue} className={FOOTER_LINK}>Annonces</Link></li>
                  <li><Link to={routes.categories} className={FOOTER_LINK}>Catégories</Link></li>
                  <li><Link to={routes.sellers} className={FOOTER_LINK}>Vendeurs</Link></li>
                  <li><Link to={routes.sell} className={FOOTER_LINK}>Vendre sur PC Paradis</Link></li>
                </ul>
              </nav>
              <nav aria-labelledby="footer-account">
                <h2 id="footer-account" className="font-semibold text-white mb-2">
                  Compte
                </h2>
                <ul>
                  <li><Link to="/auth/register" className={FOOTER_LINK}>Créer un espace</Link></li>
                  <li><Link to="/auth/login" className={FOOTER_LINK}>Connexion</Link></li>
                  <li><Link to="/seller" className={FOOTER_LINK}>Mon espace</Link></li>
                </ul>
              </nav>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/[0.08] text-center text-sm text-white/50">
            © 2026 — mali01001110
          </div>
        </div>
      </footer>
    </div>
    </NightHeroContext.Provider>
  )
}
