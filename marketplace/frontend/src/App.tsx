import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useParams, useSearchParams } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import HomePage from '@/pages/HomePage'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AdminRoute } from '@/components/AdminRoute'
import { SellerRoute } from '@/components/SellerRoute'
import { routes } from '@/lib/routes'

const PageLoading = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-gray-400 animate-pulse">
    Chargement…
  </div>
)

/** Lazy routes need a boundary; several seller and admin routes had none. */
const Load = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<PageLoading />}>{children}</Suspense>
)

// Public routes — lazy-loaded (HomePage + MainLayout stay in the initial chunk).
const CategoriesPage = lazy(() => import('@/pages/CategoriesPage'))
const CategoryPage = lazy(() => import('@/pages/CategoryPage'))
const ShopPage = lazy(() => import('@/pages/ShopPage'))
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'))
const SellersPage = lazy(() => import('@/pages/SellersPage'))
const CatalogPage = lazy(() => import('@/pages/CatalogPage'))
const SellPage = lazy(() => import('@/pages/SellPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const PasswordResetPage = lazy(() => import('@/pages/auth/PasswordResetPage'))
const PasswordResetConfirmPage = lazy(() => import('@/pages/auth/PasswordResetConfirmPage'))

// Seller dashboard routes — lazy-loaded.
const DashboardLayout = lazy(() => import('@/layouts/DashboardLayout'))
const DashboardHome = lazy(() => import('@/pages/seller/DashboardHome'))
const MyShopPage = lazy(() => import('@/pages/seller/MyShopPage'))
const MyProductsPage = lazy(() => import('@/pages/seller/MyProductsPage'))
const ProductFormPage = lazy(() => import('@/pages/seller/ProductFormPage'))
const ProfilePage = lazy(() => import('@/pages/seller/ProfilePage'))
const SecurityPage = lazy(() => import('@/pages/seller/SecurityPage'))
const ContactsPage = lazy(() => import('@/pages/seller/ContactsPage'))
const SellerAnalyticsPage = lazy(() => import('@/pages/seller/AnalyticsPage'))
const SettingsPage = lazy(() => import('@/pages/seller/SettingsPage'))

// Admin routes — lazy-loaded.
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))
const ModerationQueuePage = lazy(() => import('@/pages/admin/ModerationQueuePage'))
const SellersManagementPage = lazy(() => import('@/pages/admin/SellersManagementPage'))
const ReportsPage = lazy(() => import('@/pages/admin/ReportsPage'))
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/AdminAnalyticsPage'))

/**
 * Legacy /products/:slug and /products/:category/:slug -> /produit/:slug.
 *
 * The category segment was never validated, so any string in it rendered the
 * same listing at a 200 — an unbounded set of duplicate URLs for one page.
 */
function LegacyProductRedirect() {
  const { productSlug } = useParams<{ productSlug: string }>()
  return <Navigate to={productSlug ? routes.product(productSlug) : routes.catalogue} replace />
}

function LegacyShopRedirect() {
  const { slug } = useParams<{ slug: string }>()
  return <Navigate to={slug ? routes.shop(slug) : routes.sellers} replace />
}

/** /products?cat=gpu -> /categorie/gpu, otherwise /annonces with filters kept. */
function LegacyCatalogRedirect() {
  const [searchParams] = useSearchParams()
  const cat = searchParams.get('cat')
  if (cat) {
    const rest = new URLSearchParams(searchParams)
    rest.delete('cat')
    const qs = rest.toString()
    return <Navigate to={`${routes.category(cat)}${qs ? `?${qs}` : ''}`} replace />
  }
  const qs = searchParams.toString()
  return <Navigate to={`${routes.catalogue}${qs ? `?${qs}` : ''}`} replace />
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<MainLayout />}>
        <Route path={routes.home} element={<HomePage />} />
        <Route path={routes.categories} element={<Load><CategoriesPage /></Load>} />
        <Route path="/categorie/:slug" element={<Load><CategoryPage /></Load>} />
        <Route path={routes.catalogue} element={<Load><CatalogPage /></Load>} />
        <Route path={routes.sellers} element={<Load><SellersPage /></Load>} />
        <Route path={routes.sell} element={<Load><SellPage /></Load>} />
        <Route path="/boutique/:slug" element={<Load><ShopPage /></Load>} />
        <Route path="/produit/:productSlug" element={<Load><ProductDetailPage /></Load>} />

        {/* Legacy English URLs. Vercel answers these with a real 301; these
            routes catch direct hits that bypass the edge rules. */}
        <Route path="/products" element={<LegacyCatalogRedirect />} />
        <Route path="/products/:productSlug" element={<LegacyProductRedirect />} />
        <Route path="/products/:categorySlug/:productSlug" element={<LegacyProductRedirect />} />
        <Route path="/shop/:slug" element={<LegacyShopRedirect />} />
        <Route path="/sellers" element={<Navigate to={routes.sellers} replace />} />
        <Route
          path="/categorie/refroidissement-cpu"
          element={<Navigate to={routes.category('refroidissement-a-air')} replace />}
        />

        <Route path="/auth/register" element={<Load><RegisterPage /></Load>} />
        <Route path="/auth/login" element={<Load><LoginPage /></Load>} />
        <Route path="/auth/password-reset" element={<Load><PasswordResetPage /></Load>} />
        <Route path="/auth/password-reset/:code" element={<Load><PasswordResetConfirmPage /></Load>} />

        {/* Unknown paths used to render a blank page at HTTP 200. */}
        <Route path="*" element={<Load><NotFoundPage /></Load>} />
      </Route>

      {/* Seller dashboard routes (signed-in sellers only) */}
      <Route
        path="/seller"
        element={
          <SellerRoute>
            <Load><DashboardLayout /></Load>
          </SellerRoute>
        }
      >
        <Route index element={<Load><DashboardHome /></Load>} />
        <Route path="shop" element={<Load><MyShopPage /></Load>} />
        <Route path="products" element={<Load><MyProductsPage /></Load>} />
        <Route path="products/new" element={<Load><ErrorBoundary><ProductFormPage /></ErrorBoundary></Load>} />
        <Route
          path="products/:id/edit"
          element={<Load><ErrorBoundary><ProductFormPage /></ErrorBoundary></Load>}
        />
        <Route path="profile" element={<Load><ProfilePage /></Load>} />
        <Route path="security" element={<Load><SecurityPage /></Load>} />
        <Route path="contacts" element={<Load><ContactsPage /></Load>} />
        <Route path="analytics" element={<Load><SellerAnalyticsPage /></Load>} />
        <Route path="settings" element={<Load><SettingsPage /></Load>} />
      </Route>

      {/* Admin routes (staff only) */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Load><AdminLayout /></Load>
          </AdminRoute>
        }
      >
        <Route index element={<Load><ModerationQueuePage /></Load>} />
        <Route path="products" element={<Load><ModerationQueuePage /></Load>} />
        <Route path="sellers" element={<Load><SellersManagementPage /></Load>} />
        <Route path="reports" element={<Load><ReportsPage /></Load>} />
        <Route path="analytics" element={<Load><AdminAnalyticsPage /></Load>} />
      </Route>
    </Routes>
  )
}
