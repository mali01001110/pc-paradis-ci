import { afterEach, describe, expect, it, vi } from 'vitest'

describe('API base URL', () => {
  afterEach(() => {
    vi.resetModules()
    vi.unstubAllEnvs()
  })

  it('uses the configured API origin without a trailing slash', async () => {
    vi.stubEnv('VITE_API_URL', 'https://pc-paradis-api.onrender.com/')

    const { apiClient } = await import('./api')

    expect(apiClient.defaults.baseURL).toBe(
      'https://pc-paradis-api.onrender.com/api/v1'
    )
  })

  it('keeps same-origin API requests when no API origin is configured', async () => {
    vi.stubEnv('VITE_API_URL', '')

    const { apiClient } = await import('./api')

    expect(apiClient.defaults.baseURL).toBe('/api/v1')
  })
})

describe('API request bodies', () => {
  afterEach(() => {
    vi.resetModules()
  })

  async function captureRequest(send: () => Promise<unknown>) {
    const { apiClient } = await import('./api')
    let captured: { data: unknown; contentType: unknown } | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = { data: config.data, contentType: config.headers.getContentType() }
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
    }
    await send()
    return captured!
  }

  it('sends product image uploads as multipart FormData, not JSON', async () => {
    const { productService } = await import('./productService')
    const file = new File(['img'], 'gpu.jpg', { type: 'image/jpeg' })

    const sent = await captureRequest(() => productService.uploadImages('p1', [file]))

    expect(sent.data).toBeInstanceOf(FormData)
    expect((sent.data as FormData).get('images')).toBeInstanceOf(File)
    expect(String(sent.contentType ?? '')).not.toContain('application/json')
  })

  it('still sends plain objects and arrays as JSON', async () => {
    const { productService } = await import('./productService')

    const sent = await captureRequest(() => productService.setAttributes('p1', [{ attribute: 'a', value: 1 }]))

    expect(sent.contentType).toBe('application/json')
    expect(JSON.parse(sent.data as string)).toEqual([{ attribute: 'a', value: 1 }])
  })
})
