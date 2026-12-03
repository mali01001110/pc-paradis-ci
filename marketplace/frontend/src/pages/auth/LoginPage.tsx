import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { authService, getErrorMessage } from '@/services/api'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { AuthShell } from '@/components/auth/AuthShell'
import { FormAlert } from '@/components/ui/FormAlert'
import type { GoogleAuthResponse, LoginPayload, MFAPayload } from '@/types/auth'

const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300'
const ERROR = 'mt-1.5 text-xs text-red-600 dark:text-red-400'
const LINK =
  'rounded font-medium text-primary-700 hover:underline dark:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
const EYE_BUTTON =
  'absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

const mfaSchema = z.object({
  code: z.string().length(6, 'Code à 6 chiffres'),
})

type LoginForm = z.infer<typeof loginSchema>
type MFAForm = z.infer<typeof mfaSchema>

export default function LoginPage() {
  const [searchParams] = useSearchParams()
  const [showPw, setShowPw] = useState(false)
  const [mfaEmail, setMfaEmail] = useState(searchParams.get('email') ?? '')
  const [step, setStep] = useState<'login' | 'mfa'>(
    searchParams.get('mfa') === 'true' ? 'mfa' : 'login'
  )
  const [globalError, setGlobalError] = useState(
    searchParams.get('registered') === 'true'
      ? 'Compte créé ! Vous pouvez vous connecter.'
      : searchParams.get('verified') === 'true'
        ? 'Compte activé. Vous pouvez vous connecter.'
        : searchParams.get('reset') === 'success'
          ? 'Mot de passe modifié. Vous pouvez vous connecter.'
          : ''
  )

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })
  const mfaForm = useForm<MFAForm>({ resolver: zodResolver(mfaSchema) })

  const onLogin = async (data: LoginForm) => {
    setGlobalError('')
    const payload: LoginPayload = { email: data.email.toLowerCase(), password: data.password }
    try {
      const res = await authService.login(payload)
      if (res.data.mfa_required) {
        setMfaEmail(data.email.toLowerCase())
        setStep('mfa')
        setGlobalError('Entrez le code reçu par email.')
      } else {
        localStorage.setItem('access_token', res.data.access)
        localStorage.setItem('refresh_token', res.data.refresh)
        window.location.href = '/seller'
      }
    } catch (err) {
      setGlobalError(getErrorMessage(err))
    }
  }

  const onMFA = async (data: MFAForm) => {
    setGlobalError('')
    const payload: MFAPayload = { email: mfaEmail, code: data.code }
    try {
      const res = await authService.verifyMFA(payload)
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      window.location.href = '/seller'
    } catch (err) {
      setGlobalError(getErrorMessage(err))
    }
  }

  const [needsAccount, setNeedsAccount] = useState(false)

  const onGoogleSuccess = (data: GoogleAuthResponse) => {
    setNeedsAccount(false)
    if (data.mfa_required && data.email) {
      setMfaEmail(data.email)
      setStep('mfa')
      setGlobalError('Code de sécurité envoyé par email.')
    } else if (data.access && data.refresh) {
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      window.location.href = '/seller'
    }
  }

  const onGoogleError = (message: string, code?: string) => {
    setNeedsAccount(code === 'terms_required')
    setGlobalError(code === 'terms_required' ? "Aucun espace vendeur n'est associé à ce compte Google." : message)
  }

  const resendCode = async () => {
    try {
      await authService.resendMFA(mfaEmail)
      setGlobalError('Nouveau code envoyé.')
    } catch {
      setGlobalError('Erreur lors du renvoi du code.')
    }
  }

  // Confirmations and instructions in green, failures in red.
  const isConfirmation = /créé|confirmé|envoyé|activé|modifié|Entrez le code/.test(globalError)

  return (
    <AuthShell
      pitch
      title={step === 'login' ? 'Connexion vendeur' : 'Code de sécurité'}
      description={step === 'login' ? 'Accédez à votre espace de vente.' : 'Entrez le code reçu par email.'}
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/auth/register" className={LINK}>
            Créer un espace
          </Link>
        </>
      }
    >
      {globalError && <FormAlert tone={isConfirmation ? 'success' : 'error'}>{globalError}</FormAlert>}

      {step === 'login' ? (
        <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className={LABEL}>Email</label>
            <input id="login-email" {...loginForm.register('email')} type="email" autoComplete="email" className="input-field" placeholder="vendeur@exemple.ci" />
            {loginForm.formState.errors.email && <p className={ERROR}>{loginForm.formState.errors.email.message}</p>}
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <label htmlFor="login-password" className="text-sm font-medium text-gray-700 dark:text-gray-300">Mot de passe</label>
              <Link to="/auth/password-reset" className={`${LINK} text-xs`}>
                Mot de passe oublié ?
              </Link>
            </div>
            <div className="relative">
              <input id="login-password" {...loginForm.register('password')} type={showPw ? 'text' : 'password'} autoComplete="current-password" className="input-field pr-12" />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPw}
                className={EYE_BUTTON}
              >
                {showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
            {loginForm.formState.errors.password && <p className={ERROR}>{loginForm.formState.errors.password.message}</p>}
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={loginForm.formState.isSubmitting}>
            {loginForm.formState.isSubmitting ? 'Connexion…' : 'Se connecter'}
          </button>
          <GoogleSignInButton termsAccepted={false} onSuccess={onGoogleSuccess} onError={onGoogleError} />
          {needsAccount && (
            <p className="text-center text-sm">
              <Link to="/auth/register" className={LINK}>
                Créer mon espace avec Google →
              </Link>
            </p>
          )}
        </form>
      ) : (
        <form onSubmit={mfaForm.handleSubmit(onMFA)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="mfa-code" className={LABEL}>Code à 6 chiffres</label>
            <input
              id="mfa-code"
              {...mfaForm.register('code')}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="input-field text-center text-2xl tracking-[0.5em] font-mono tabular-nums"
              placeholder="000000"
              maxLength={6}
            />
            {mfaForm.formState.errors.code && <p className={ERROR}>{mfaForm.formState.errors.code.message}</p>}
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={mfaForm.formState.isSubmitting}>
            Vérifier
          </button>
          <button type="button" onClick={resendCode} className={`w-full ${LINK} py-1`}>
            Je n'ai pas reçu de code → Renvoyer
          </button>
          <button
            type="button"
            onClick={() => setStep('login')}
            className="w-full rounded py-1 text-sm text-gray-600 hover:text-gray-900 hover:underline dark:text-gray-400 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            ← Retour à la connexion
          </button>
        </form>
      )}
    </AuthShell>
  )
}