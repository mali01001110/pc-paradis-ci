import type { ApiError } from '@/types/auth'

/**
 * The HTTP client behind every service call.
 *
 * This replaced axios, which was 30 kB gzipped — the largest single dependency
 * in the initial bundle, for a handful of JSON calls the platform's own `fetch`
 * covers. The surface (`get`/`post`/`patch`/`delete` resolving to `{ data }`,
 * and errors carrying `response.data`) is deliberately the same as the axios
 * instance it replaced, so no service or component had to change.
 */
const API_ORIGIN = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') ?? ''
export const API_BASE = `${API_ORIGIN}/api/v1`

export interface ApiResponse<T> {
  data: T
  status: number
}

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined | null>
  headers?: Record<string, string>
  signal?: AbortSignal
}

/** Carries `response` so `getErrorMessage` reads it the way it read axios's. */
export class ApiRequestError extends Error {
  readonly status: number
  readonly response: { status: number; data: ApiError | undefined }

  constructor(status: number, data: ApiError | undefined, url: string) {
    super(`HTTP ${status} on ${url}`)
    this.name = 'ApiRequestError'
    this.status = status
    this.response = { status, data }
  }
}

export function isApiError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const url = `${API_BASE}${path}`
  if (!params) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.append(key, String(value))
  }
  const query = search.toString()
  return query ? `${url}?${query}` : url
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * One refresh at a time.
 *
 * Token rotation is enabled on the backend, so two parallel refreshes would
 * invalidate each other and sign the seller out. Callers that hit a 401 at the
 * same moment share this promise instead.
 */
let refreshInFlight: Promise<boolean> | null = null

async function refreshAccessToken(): Promise<boolean> {
  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) return false

  refreshInFlight ??= (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/token/refresh/`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      })
      if (!response.ok) throw new Error('refresh failed')
      const data = (await response.json()) as { access: string; refresh?: string }
      localStorage.setItem('access_token', data.access)
      if (data.refresh) localStorage.setItem('refresh_token', data.refresh)
      return true
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      return false
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  isRetry = false
): Promise<ApiResponse<T>> {
  const url = buildUrl(path, options.params)
  const headers: Record<string, string> = { ...options.headers }

  const access = localStorage.getItem('access_token')
  if (access) headers.Authorization = `Bearer ${access}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    // Never set Content-Type for FormData: the browser has to add the
    // multipart boundary itself, and overriding it makes the upload endpoints
    // reject the request with HTTP 415.
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] ??= 'application/json'
    payload = JSON.stringify(body)
  }

  const response = await fetch(url, {
    method,
    headers,
    body: payload,
    credentials: 'include',
    signal: options.signal,
  })

  if (response.status === 401 && !isRetry && !path.includes('/auth/')) {
    if (await refreshAccessToken()) {
      return send<T>(method, path, body, options, true)
    }
  }

  const data = await readBody(response)
  if (!response.ok) {
    throw new ApiRequestError(response.status, data as ApiError | undefined, url)
  }
  return { data: data as T, status: response.status }
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => send<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>('POST', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>('PATCH', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>('PUT', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    send<T>('DELETE', path, undefined, options),
}
