import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const googleLogin = vi.fn()
vi.mock('@/services/api', () => ({
  authService: { googleLogin: (...args: unknown[]) => googleLogin(...args) },
  getErrorMessage: (err: { response?: { data?: { detail?: string } } }) =>
    err.response?.data?.detail ?? 'erreur',
}))

type CodeCallback = (response: { code?: string }) => void

function installFakeGis() {
  let callback: CodeCallback = () => {}
  const requestCode = vi.fn(() => callback({ code: 'one-time-code' }))
  const initCodeClient = vi.fn((config: { callback: CodeCallback }) => {
    callback = config.callback
    return { requestCode }
  })
  window.google = { accounts: { oauth2: { initCodeClient } } } as unknown as Window['google']
  return { initCodeClient, requestCode }
}

async function loadButton() {
  vi.resetModules()
  return (await import('./GoogleSignInButton')).default
}

describe('GoogleSignInButton', () => {
  beforeEach(() => {
    googleLogin.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    delete window.google
  })

  it('renders nothing when no Google client ID is configured', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    const GoogleSignInButton = await loadButton()
    const { container } = render(
      <GoogleSignInButton termsAccepted={false} onSuccess={vi.fn()} onError={vi.fn()} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('sends the Google code and terms flag to the API, then reports success', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com')
    const { initCodeClient, requestCode } = installFakeGis()
    googleLogin.mockResolvedValue({ data: { access: 'a', refresh: 'r', mfa_required: false } })
    const onSuccess = vi.fn()
    const GoogleSignInButton = await loadButton()

    render(<GoogleSignInButton termsAccepted onSuccess={onSuccess} onError={vi.fn()} />)
    const button = await screen.findByRole('button', { name: /continuer avec google/i })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)

    expect(requestCode).toHaveBeenCalledOnce()
    expect(initCodeClient.mock.calls[0][0]).toMatchObject({
      client_id: 'client-id.apps.googleusercontent.com',
      ux_mode: 'popup',
      scope: 'openid email profile',
    })
    await waitFor(() =>
      expect(onSuccess).toHaveBeenCalledWith({ access: 'a', refresh: 'r', mfa_required: false }),
    )
    expect(googleLogin).toHaveBeenCalledWith({ code: 'one-time-code', terms_accepted: true })
  })

  it('passes the API error code (e.g. terms_required) to onError', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com')
    installFakeGis()
    googleLogin.mockRejectedValue({ response: { data: { detail: 'Aucun compte', code: 'terms_required' } } })
    const onError = vi.fn()
    const GoogleSignInButton = await loadButton()

    render(<GoogleSignInButton termsAccepted={false} onSuccess={vi.fn()} onError={onError} />)
    const button = await screen.findByRole('button', { name: /continuer avec google/i })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)

    await waitFor(() => expect(onError).toHaveBeenCalledWith('Aucun compte', 'terms_required'))
    expect(googleLogin).toHaveBeenCalledWith({ code: 'one-time-code', terms_accepted: false })
  })
})
