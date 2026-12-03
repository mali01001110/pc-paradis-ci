import { useEffect, useRef, useState } from 'react'
import { authService, getErrorMessage } from '@/services/api'
import {
  createGoogleCodeClient,
  GooglePopupClosedError,
  isGoogleAuthEnabled,
  loadGoogleScript,
  type GoogleCodeClient,
} from '@/lib/googleAuth'
import type { GoogleAuthResponse } from '@/types/auth'

interface GoogleSignInButtonProps {
  /** Sent to the API: allows creating a new seller account (register page only). */
  termsAccepted: boolean
  label?: string
  onSuccess: (data: GoogleAuthResponse) => void
  onError: (message: string, code?: string) => void
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export default function GoogleSignInButton({
  termsAccepted,
  label = 'Continuer avec Google',
  onSuccess,
  onError,
}: GoogleSignInButtonProps) {
  const [ready, setReady] = useState(false)
  const [pending, setPending] = useState(false)
  const clientRef = useRef<GoogleCodeClient | null>(null)
  // Callbacks fire after the popup closes; read the latest props through refs.
  const latest = useRef({ termsAccepted, onSuccess, onError })
  latest.current = { termsAccepted, onSuccess, onError }

  useEffect(() => {
    if (!isGoogleAuthEnabled()) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled) return
        clientRef.current = createGoogleCodeClient(
          async (code) => {
            try {
              const res = await authService.googleLogin({
                code,
                terms_accepted: latest.current.termsAccepted,
              })
              latest.current.onSuccess(res.data)
            } catch (err) {
              const data = (err as { response?: { data?: { code?: string } } }).response?.data
              latest.current.onError(getErrorMessage(err), data?.code)
            } finally {
              setPending(false)
            }
          },
          (error) => {
            setPending(false)
            if (!(error instanceof GooglePopupClosedError)) latest.current.onError(error.message)
          },
        )
        setReady(true)
      })
      .catch((err: Error) => {
        if (!cancelled) latest.current.onError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!isGoogleAuthEnabled()) return null

  const handleClick = () => {
    if (!clientRef.current) return
    setPending(true)
    // Must run synchronously inside the click handler or browsers block the popup.
    clientRef.current.requestCode()
  }

  return (
    <div>
      <div className="relative my-2 flex items-center" aria-hidden="true">
        <div className="flex-grow border-t border-gray-900/10 dark:border-white/10" />
        <span className="mx-3 text-xs font-medium uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">ou</span>
        <div className="flex-grow border-t border-gray-900/10 dark:border-white/10" />
      </div>
      <button
        type="button"
        onClick={handleClick}
        disabled={!ready || pending}
        aria-busy={pending}
        className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-[inset_0_1px_0_#fff,0_1px_2px_rgba(16,24,40,0.05)] transition-[background-color,border-color,transform] duration-200 hover:bg-gray-50 active:scale-[0.98] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-gray-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
      >
        <GoogleLogo />
        {pending ? 'Connexion à Google…' : label}
      </button>
    </div>
  )
}
