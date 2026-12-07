import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The HTTP client, exercised through real `fetch` calls.
 *
 * axios used to sit here; these assert the behaviour that mattered and was easy
 * to get wrong on the way out — FormData keeping its own Content-Type, JSON
 * bodies still being JSON, the bearer token, and the 401 refresh-and-retry.
 */
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function calls() {
  return vi.mocked(globalThis.fetch).mock.calls as unknown as [string, RequestInit][]
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})))
})

afterEach(() => {
  vi.resetModules()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('API base URL', () => {
  it('uses the configured API origin without a trailing slash', async () => {
    vi.stubEnv('VITE_API_URL', 'https://pc-paradis-api.onrender.com/')
    const { API_BASE } = await import('./api')
    expect(API_BASE).toBe('https://pc-paradis-api.onrender.com/api/v1')
  })

  it('keeps same-origin API requests when no API origin is configured', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const { API_BASE } = await import('./api')
    expect(API_BASE).toBe('/api/v1')
  })
})

describe('API request bodies', () => {
  it('sends product image uploads as multipart FormData, not JSON', async () => {
    const { productService } = await import('./productService')
    const file = new File(['img'], 'gpu.jpg', { type: 'image/jpeg' })

    await productService.uploadImages('p1', [file])

    const [, init] = calls()[0]
    expect(init.body).toBeInstanceOf(FormData)
    expect((init.body as FormData).get('images')).toBeInstanceOf(File)
    // Setting it by hand drops the multipart boundary and the upload 415s.
    expect(init.headers).not.toHaveProperty('Content-Type')
  })

  it('still sends plain objects and arrays as JSON', async () => {
    const { productService } = await import('./productService')

    await productService.setAttributes('p1', [{ attribute: 'a', value: 1 }])

    const [, init] = calls()[0]
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json')
    expect(JSON.parse(init.body as string)).toEqual([{ attribute: 'a', value: 1 }])
  })

  it('serialises query params and drops empty ones', async () => {
    const { productService } = await import('./productService')

    await productService.listProducts({ category: 'gpu', q: '', page: '2' })

    expect(calls()[0][0]).toContain('category=gpu')
    expect(calls()[0][0]).toContain('page=2')
    expect(calls()[0][0]).not.toContain('q=')
  })
})

describe('authentication', () => {
  it('attaches the access token', async () => {
    localStorage.setItem('access_token', 'abc123')
    const { productService } = await import('./productService')

    await productService.listProducts({})

    expect((calls()[0][1].headers as Record<string, string>).Authorization).toBe('Bearer abc123')
  })

  it('refreshes once on 401 and replays the request', async () => {
    localStorage.setItem('access_token', 'stale')
    localStorage.setItem('refresh_token', 'r1')
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(jsonResponse({ detail: 'expiré' }, 401))
      .mockResolvedValueOnce(jsonResponse({ access: 'fresh', refresh: 'r2' }))
      .mockResolvedValueOnce(jsonResponse({ count: 0, results: [] }))

    const { productService } = await import('./productService')
    const response = await productService.listProducts({})

    expect(response.data).toEqual({ count: 0, results: [] })
    expect(localStorage.getItem('access_token')).toBe('fresh')
    expect(localStorage.getItem('refresh_token')).toBe('r2')
    expect((calls()[2][1].headers as Record<string, string>).Authorization).toBe('Bearer fresh')
  })

  it('signs the seller out when the refresh is rejected', async () => {
    localStorage.setItem('access_token', 'stale')
    localStorage.setItem('refresh_token', 'dead')
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(jsonResponse({ detail: 'expiré' }, 401))
      .mockResolvedValueOnce(jsonResponse({ detail: 'invalide' }, 401))

    const { productService } = await import('./productService')
    await expect(productService.listProducts({})).rejects.toThrow()
    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem('refresh_token')).toBeNull()
  })

  it('does not try to refresh a failed sign-in', async () => {
    localStorage.setItem('refresh_token', 'r1')
    vi.mocked(globalThis.fetch).mockResolvedValue(jsonResponse({ detail: 'Identifiants invalides' }, 401))

    const { authService } = await import('./api')
    await expect(authService.login({ email: 'a@b.c', password: 'x' })).rejects.toThrow()
    expect(calls()).toHaveLength(1)
  })

  it('refreshes only once when several requests get a 401 together', async () => {
    // Token rotation is on: two refreshes would invalidate each other.
    localStorage.setItem('access_token', 'stale')
    localStorage.setItem('refresh_token', 'r1')
    const fetchMock = vi.mocked(globalThis.fetch)
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)
      if (url.includes('/auth/token/refresh/')) return jsonResponse({ access: 'fresh' })
      const header = fetchMock.mock.calls.at(-1)?.[1] as RequestInit | undefined
      const auth = (header?.headers as Record<string, string>)?.Authorization
      return auth === 'Bearer fresh' ? jsonResponse({ ok: true }) : jsonResponse({}, 401)
    })

    const { productService } = await import('./productService')
    await Promise.all([productService.listProducts({}), productService.listProducts({})])

    const refreshCalls = calls().filter(([url]) => url.includes('/auth/token/refresh/'))
    expect(refreshCalls).toHaveLength(1)
  })
})

describe('errors', () => {
  it('surfaces the API detail message', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(jsonResponse({ detail: 'Produit introuvable.' }, 404))
    const { getErrorMessage } = await import('./api')
    const { productService } = await import('./productService')

    const error = await productService.getProduct('absent').catch((e) => e)
    expect(getErrorMessage(error)).toBe('Produit introuvable.')
  })

  it('surfaces the first field error of a validation response', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(jsonResponse({ price: ['Ce champ est requis.'] }, 400))
    const { getErrorMessage } = await import('./api')
    const { productService } = await import('./productService')

    const error = await productService
      .createProduct({ title: 'RTX 4070', category_id: 'c1', price: 0, condition: 'NEUF' })
      .catch((e) => e)
    expect(getErrorMessage(error)).toBe('price: Ce champ est requis.')
  })
})
