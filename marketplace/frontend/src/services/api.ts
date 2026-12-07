import { apiClient, isApiError } from './http'
import type {
  AuthTokens,
  ChangePasswordPayload,
  GoogleAuthPayload,
  GoogleAuthResponse,
  LoginPayload,
  MFAPayload,
  RegisterPayload,
  ApiError,
  Seller,
  RegisterResponse,
  SellerUpdatePayload,
} from '@/types/auth'

export { apiClient, API_BASE, ApiRequestError, isApiError } from './http'

export const authService = {
  register: (payload: RegisterPayload) =>
    apiClient.post<RegisterResponse>('/auth/register/', payload),

  login: (payload: LoginPayload) =>
    apiClient.post<AuthTokens>('/auth/login/', payload),

  // X-Requested-With is the backend's CSRF guard for popup-mode Google codes.
  googleLogin: (payload: GoogleAuthPayload) =>
    apiClient.post<GoogleAuthResponse>('/auth/google/', payload, {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }),

  verifyMFA: (payload: MFAPayload) =>
    apiClient.post<AuthTokens>('/auth/mfa/verify/', payload),

  resendMFA: (email: string) =>
    apiClient.post('/auth/mfa/resend/', { email }),

  logout: (refresh: string) =>
    apiClient.post('/auth/logout/', { refresh }),

  getMe: () =>
    apiClient.get<Seller>('/auth/me/'),

  updateMe: (data: Partial<SellerUpdatePayload>) =>
    apiClient.patch<Seller>('/auth/me/', data),

  uploadProfileImage: (field: 'logo' | 'photo', file: File) => {
    const formData = new FormData()
    formData.append('field', field)
    formData.append('image', file)
    // No Content-Type: fetch adds multipart/form-data with the boundary.
    return apiClient.post<Seller>('/auth/me/profile-image/', formData)
  },

  changePassword: (payload: ChangePasswordPayload) =>
    apiClient.post('/auth/password/change/', payload),

  enableMFA: (password: string) =>
    apiClient.post('/auth/mfa/enable/', { password }),

  disableMFA: (password: string) =>
    apiClient.post('/auth/mfa/disable/', { password }),

  requestPasswordReset: (email: string) =>
    apiClient.post('/auth/password/reset/', { email }),

  confirmPasswordReset: (email: string, code: string, password: string) =>
    apiClient.post('/auth/password/reset/confirm/', { email, code, password }),
}

export function setTokens(tokens: AuthTokens) {
  localStorage.setItem('access_token', tokens.access)
  localStorage.setItem('refresh_token', tokens.refresh)
}

export function clearTokens() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}

export function hasValidToken() {
  return !!localStorage.getItem('access_token')
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    const data = error.response.data as ApiError | undefined
    if (typeof data?.detail === 'string') return data.detail
    if (typeof data?.message === 'string') return data.message
    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0]
      const val = data[firstKey]
      if (Array.isArray(val)) return `${firstKey}: ${val[0]}`
      if (typeof val === 'string') return `${firstKey}: ${val}`
    }
  }
  if (error instanceof Error) return error.message
  return 'Une erreur est survenue. Veuillez réessayer.'
}