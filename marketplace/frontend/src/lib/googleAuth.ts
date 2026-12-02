/**
 * Google Identity Services (GIS) — authorization-code flow, popup mode.
 *
 * The browser only ever receives a one-time authorization code; the backend
 * exchanges it with the client secret (see backend apps/accounts/google_oauth.py).
 */

const GIS_SRC = 'https://accounts.google.com/gsi/client'

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

export const isGoogleAuthEnabled = () => GOOGLE_CLIENT_ID.length > 0

interface CodeResponse {
  code?: string
  error?: string
  error_description?: string
}

interface CodeClientError {
  type: 'popup_failed_to_open' | 'popup_closed' | 'unknown'
}

export interface GoogleCodeClient {
  requestCode: () => void
}

interface GoogleAccounts {
  oauth2: {
    initCodeClient: (config: {
      client_id: string
      scope: string
      ux_mode: 'popup'
      select_account?: boolean
      callback: (response: CodeResponse) => void
      error_callback?: (error: CodeClientError) => void
    }) => GoogleCodeClient
  }
}

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts }
  }
}

let scriptPromise: Promise<void> | null = null

export function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('Impossible de charger Google. Vérifiez votre connexion.'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

export class GooglePopupClosedError extends Error {}

/**
 * Build a code client. `onCode` receives the authorization code; `onError`
 * receives a user-facing error (GooglePopupClosedError when the user cancels).
 */
export function createGoogleCodeClient(
  onCode: (code: string) => void,
  onError: (error: Error) => void,
): GoogleCodeClient {
  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) throw new Error('Google non chargé.')

  return oauth2.initCodeClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: 'openid email profile',
    ux_mode: 'popup',
    select_account: true,
    callback: (response) => {
      if (response.code) onCode(response.code)
      else onError(new Error(response.error_description || 'Connexion Google refusée.'))
    },
    error_callback: (error) => {
      if (error.type === 'popup_closed') onError(new GooglePopupClosedError('Fenêtre Google fermée.'))
      else if (error.type === 'popup_failed_to_open')
        onError(new Error('Autorisez les fenêtres pop-up pour vous connecter avec Google.'))
      else onError(new Error('Connexion Google impossible.'))
    },
  })
}
