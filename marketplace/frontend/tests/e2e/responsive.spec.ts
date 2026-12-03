import { test, expect, type Page } from '@playwright/test'
import {
  mockApi,
  login,
  adminProductList,
  adminStats,
  reportList,
  publicSellerList,
  product,
} from './mocks'

/**
 * Mobile layout guard: every page must fit a small phone viewport without
 * horizontal scrolling, and the dashboards must expose their navigation.
 *
 * Set SCREENSHOT_DIR to also save a full-page screenshot of each route.
 */

const PHONE = { width: 360, height: 740 }

const PUBLIC_ROUTES = [
  '/',
  '/categories',
  '/products',
  `/products/${product.category_slug}/${product.slug}`,
  '/sellers',
  '/auth/login',
  '/auth/register',
  '/auth/password-reset',
]

const SELLER_ROUTES = [
  '/seller',
  '/seller/shop',
  '/seller/products',
  '/seller/products/new',
  '/seller/analytics',
  '/seller/contacts',
  '/seller/profile',
  '/seller/security',
  '/seller/settings',
]

const ADMIN_ROUTES = ['/admin/products', '/admin/sellers', '/admin/reports', '/admin/analytics']

async function mockDashboardApi(page: Page) {
  await page.route('**/api/v1/admin/stats/', (route) => route.fulfill({ json: adminStats }))
  await page.route('**/api/v1/admin/products/?*', (route) => route.fulfill({ json: adminProductList }))
  await page.route('**/api/v1/reports/?*', (route) => route.fulfill({ json: reportList }))
  await page.route('**/api/v1/sellers/?*', (route) => route.fulfill({ json: publicSellerList }))
  await page.route('**/api/v1/auth/admin/sellers/?*', (route) =>
    route.fulfill({
      json: {
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            id: 's-1',
            email: 'vendeur.avec.une.adresse.longue@exemple.ci',
            first_name: 'Jean',
            last_name: 'Kouassi',
            business_name: 'TechStore Abidjan',
            city: 'Abidjan',
            commune: 'Cocody',
            status: 'ACTIVE',
            product_count: 12,
          },
        ],
      },
    })
  )
  await page.route('**/api/v1/analytics/sellers/me/', (route) =>
    route.fulfill({
      json: {
        total_views: 1200,
        total_phone_contacts: 14,
        total_whatsapp_contacts: 33,
        product_count: 1,
        products: [
          { product_id: 'p-1', title: product.title, total_views: 1200, phone_contacts: 14, whatsapp_contacts: 33 },
        ],
      },
    })
  )
  await page.route('**/api/v1/analytics/admin/', (route) =>
    route.fulfill({
      json: {
        total_views: 1200,
        total_products: 40,
        total_sellers: 12,
        total_shops: 10,
        total_categories: 26,
        total_contacts: 47,
        by_category: [{ category__name: 'Cartes graphiques', category__slug: 'gpu', views: 800, products: 20 }],
        top_searches: [{ query: 'rtx 4070', search_count: 31 }],
      },
    })
  )
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    const offenders = [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.right <= root.clientWidth + 1) return false
        // Ignore content inside an intentional horizontal scroller.
        for (let p = el.parentElement; p; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX
          if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') return false
        }
        return true
      })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 80)}`)
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, offenders }
  })
  expect(overflow.offenders, `elements overflowing ${page.url()}`).toEqual([])
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth)
}

async function snap(page: Page, name: string, fullPage = false) {
  const dir = process.env.SCREENSHOT_DIR
  if (dir) await page.screenshot({ path: `${dir}/${name}.png`, fullPage })
}

async function visit(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await expectNoHorizontalOverflow(page)
  await snap(page, path.replace(/^\//, '').replace(/[/?=&]/g, '_') || 'home', true)
}

for (const width of [768, 1024]) {
  test.describe(`${width}px layout`, () => {
    test.use({ viewport: { width, height: 900 } })

    test.beforeEach(async ({ page }) => {
      await mockApi(page)
      await mockDashboardApi(page)
    })

    for (const path of ['/', '/products', `/products/${product.category_slug}/${product.slug}`, '/seller', '/admin/products']) {
      test(`${path} fits the screen`, async ({ page }) => {
        if (path.startsWith('/seller') || path.startsWith('/admin')) await login(page)
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await expectNoHorizontalOverflow(page)
      })
    }

    test('category dropdown stays inside the viewport', async ({ page }) => {
      test.skip(width < 1024, 'the category nav is in the mobile menu below lg')
      await page.goto('/')
      const last = page.getByRole('link', { name: /Accessoires/i }).first()
      await last.hover()
      const panel = page.getByRole('link', { name: /Tapis de souris/i }).first()
      await expect(panel).toBeVisible()
      await expectNoHorizontalOverflow(page)
      await snap(page, `dropdown-${width}`)
    })
  })
}

test.describe('mobile layout', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  test.beforeEach(async ({ page }) => {
    await mockApi(page)
    await mockDashboardApi(page)
  })

  for (const path of PUBLIC_ROUTES) {
    test(`public ${path} fits the screen`, async ({ page }) => {
      await visit(page, path)
    })
  }

  for (const path of [...SELLER_ROUTES, ...ADMIN_ROUTES]) {
    test(`dashboard ${path} fits the screen`, async ({ page }) => {
      await login(page)
      await visit(page, path)
    })
  }

  test('main menu opens, links work, and it closes after navigating', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    const menu = page.getByRole('navigation', { name: 'Menu mobile' })
    await expect(menu).toBeVisible()
    await menu.getByRole('button', { name: /Composants internes/i }).click()
    await snap(page, 'mobile-menu-open')
    await menu.getByRole('link', { name: /Processeurs|CPU/i }).first().click()
    await expect(page).toHaveURL(/\/products\?cat=cpu/)
    await expect(menu).toBeHidden()
  })

  test('seller dashboard exposes its navigation on phones', async ({ page }) => {
    await login(page)
    await page.goto('/seller')
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    const drawer = page.getByRole('dialog', { name: 'Navigation espace vendeur' })
    await expect(drawer).toBeVisible()
    await snap(page, 'seller-drawer-open')
    await drawer.getByRole('link', { name: 'Mes produits' }).click()
    await expect(page).toHaveURL(/\/seller\/products$/)
    await expect(drawer).toBeHidden()
  })

  test('admin dashboard exposes its navigation on phones', async ({ page }) => {
    await login(page)
    await page.goto('/admin/products')
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    const drawer = page.getByRole('dialog', { name: 'Navigation administration' })
    await expect(drawer).toBeVisible()
    await snap(page, 'admin-drawer-open')
    await drawer.getByRole('link', { name: 'Signalements' }).click()
    await expect(page).toHaveURL(/\/admin\/reports$/)
    await expect(drawer).toBeHidden()
  })

  test('product page shows a contact bar once the inline buttons scroll away', async ({ page }) => {
    await page.goto(`/products/${product.category_slug}/${product.slug}`)
    const bar = page.getByTestId('mobile-contact-bar')
    await expect(page.getByText(/Appeler \+2250708091011/)).toBeVisible()
    await expect(bar).toBeHidden()
    await page.mouse.wheel(0, 5000)
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: 'Appeler' })).toHaveAttribute('href', /^tel:/)
    await snap(page, 'product-contact-bar')
  })
})
