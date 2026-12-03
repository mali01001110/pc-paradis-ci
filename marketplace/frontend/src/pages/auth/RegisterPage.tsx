import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { authService, getErrorMessage } from '@/services/api'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { AuthShell } from '@/components/auth/AuthShell'
import { FormAlert } from '@/components/ui/FormAlert'
import type { GoogleAuthResponse, RegisterPayload } from '@/types/auth'

const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300'
const ERROR = 'mt-1.5 text-xs text-red-600 dark:text-red-400'
const LINK =
  'rounded font-medium text-primary-700 hover:underline dark:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

const schema = z
  .object({
    email: z.string().email('Adresse email invalide'),
    first_name: z.string().min(1, 'Prénom obligatoire'),
    last_name: z.string().min(1, 'Nom obligatoire'),
    business_name: z.string().min(1, 'Nom commercial obligatoire'),
    phone: z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro invalide (ex: +2250708091011)'),
    whatsapp: z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro WhatsApp invalide'),
    password: z.string().min(8, '8 caractères minimum').regex(/[A-Z]/, 'Une majuscule requise').regex(/[0-9]/, 'Un chiffre requis'),
    password2: z.string(),
    terms_accepted: z.boolean().refine((v) => v === true, 'Vous devez accepter les CGU'),
    website: z.string().max(0, 'Requête refusée').optional(),
  })
  .refine((d) => d.password === d.password2, { message: 'Les mots de passe ne correspondent pas', path: ['password2'] })

type Form = z.infer<typeof schema>

export default function RegisterPage() {
  const [showPw, setShowPw] = useState(false)
  const [globalError, setGlobalError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: Form) => {
    setGlobalError('')
    const payload: RegisterPayload = {
      email: data.email.toLowerCase(),
      first_name: data.first_name,
      last_name: data.last_name,
      business_name: data.business_name,
      phone: data.phone,
      whatsapp: data.whatsapp,
      password: data.password,
      password2: data.password2,
      terms_accepted: data.terms_accepted,
      website: data.website,
    }
    try {
      await authService.register(payload)
      window.location.href = '/auth/login?registered=true'
    } catch (err) {
      setGlobalError(getErrorMessage(err))
    }
  }

  const onGoogleSuccess = (data: GoogleAuthResponse) => {
    if (data.access && data.refresh) {
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      window.location.href = '/seller'
    } else if (data.mfa_required && data.email) {
      // Existing account with MFA: the code was emailed; finish on the login page.
      window.location.href = `/auth/login?mfa=true&email=${encodeURIComponent(data.email)}`
    }
  }

  return (
    <AuthShell
      pitch
      title="Créer mon espace vendeur"
      description="Gratuit. Sans commission. Sans engagement."
      footer={
        <>
          Déjà inscrit ?{' '}
          <Link to="/auth/login" className={LINK}>
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {globalError && <FormAlert tone="error">{globalError}</FormAlert>}

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div>
            <label htmlFor="reg-first-name" className={LABEL}>Prénom</label>
            <input id="reg-first-name" {...register('first_name')} autoComplete="given-name" className="input-field" placeholder="Jean" />
            {errors.first_name && <p className={ERROR}>{errors.first_name.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-last-name" className={LABEL}>Nom</label>
            <input id="reg-last-name" {...register('last_name')} autoComplete="family-name" className="input-field" placeholder="Kouassi" />
            {errors.last_name && <p className={ERROR}>{errors.last_name.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="reg-business-name" className={LABEL}>Nom commercial</label>
          <input id="reg-business-name" {...register('business_name')} autoComplete="organization" className="input-field" placeholder="TechStore Abidjan" />
          {errors.business_name && <p className={ERROR}>{errors.business_name.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className={LABEL}>Email</label>
          <input id="reg-email" {...register('email')} type="email" autoComplete="email" className="input-field" placeholder="vendeur@exemple.ci" />
          {errors.email && <p className={ERROR}>{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-phone" className={LABEL}>Téléphone</label>
            <input id="reg-phone" {...register('phone')} type="tel" autoComplete="tel" className="input-field" placeholder="+2250708091011" />
            {errors.phone && <p className={ERROR}>{errors.phone.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-whatsapp" className={LABEL}>WhatsApp</label>
            <input id="reg-whatsapp" {...register('whatsapp')} type="tel" autoComplete="tel" className="input-field" placeholder="+2250708091011" />
            {errors.whatsapp && <p className={ERROR}>{errors.whatsapp.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className={LABEL}>Mot de passe</label>
          <div className="relative">
            <input id="reg-password" {...register('password')} type={showPw ? 'text' : 'password'} autoComplete="new-password" className="input-field pr-12" placeholder="Min. 8 caractères" />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
              aria-pressed={showPw}
              className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && <p className={ERROR}>{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-password2" className={LABEL}>Confirmer le mot de passe</label>
          <input id="reg-password2" {...register('password2')} type={showPw ? 'text' : 'password'} autoComplete="new-password" className="input-field" placeholder="Confirmez" />
          {errors.password2 && <p className={ERROR}>{errors.password2.message}</p>}
        </div>

        {/* Honeypot : champ invisible, les bots le remplissent */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input type="text" id="website" {...register('website')} tabIndex={-1} autoComplete="off" />
        </div>

        <div>
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="reg-terms"
              {...register('terms_accepted')}
              className="mt-0.5 size-4 shrink-0 rounded border-gray-300 accent-primary-600"
            />
            <label htmlFor="reg-terms" className="text-sm text-gray-600 dark:text-gray-400">
              J'accepte les{' '}
              <a href="/terms" className={LINK}>conditions d'utilisation</a>
            </label>
          </div>
          {errors.terms_accepted && <p className={ERROR}>{errors.terms_accepted.message}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
          {isSubmitting ? 'Création…' : 'Créer mon espace'}
        </button>
        <GoogleSignInButton
          termsAccepted
          label="S'inscrire avec Google"
          onSuccess={onGoogleSuccess}
          onError={(message) => setGlobalError(message)}
        />
        <p className="text-center text-xs text-gray-500 dark:text-gray-400">
          En continuant avec Google, vous acceptez les{' '}
          <a href="/terms" className={LINK}>conditions d'utilisation</a>.
        </p>
      </form>
    </AuthShell>
  )
}