import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { authService, getErrorMessage } from '@/services/api'
import { AuthShell } from '@/components/auth/AuthShell'
import { FormAlert } from '@/components/ui/FormAlert'

const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300'
const ERROR = 'mt-1.5 text-xs text-red-600 dark:text-red-400'
const LINK =
  'rounded font-medium text-primary-700 hover:underline dark:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
const FIELD_ICON = 'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500'

const schema = z
  .object({
    email: z.string().email('Email invalide'),
    password: z.string().min(8, 'Au moins 8 caractères'),
    password2: z.string().min(1, 'Confirmez le mot de passe'),
  })
  .refine((d) => d.password === d.password2, {
    path: ['password2'],
    message: 'Les mots de passe ne correspondent pas',
  })

type Form = z.infer<typeof schema>

export default function PasswordResetConfirmPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)
  const [globalError, setGlobalError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: Form) => {
    setGlobalError('')
    try {
      await authService.confirmPasswordReset(
        data.email.toLowerCase(),
        code ?? '',
        data.password
      )
      navigate('/auth/login?reset=success')
    } catch (err) {
      setGlobalError(getErrorMessage(err))
    }
  }

  return (
    <AuthShell
      title="Nouveau mot de passe"
      description="Saisissez votre email et votre nouveau mot de passe."
      footer={
        <Link to="/auth/login" className={LINK}>
          ← Retour à la connexion
        </Link>
      }
    >
      {globalError && <FormAlert tone="error">{globalError}</FormAlert>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="confirm-email" className={LABEL}>
            Email
          </label>
          <div className="relative">
            <Mail size={16} aria-hidden="true" className={FIELD_ICON} />
            <input
              id="confirm-email"
              {...register('email')}
              type="email"
              autoComplete="email"
              className="input-field pl-10"
              placeholder="vendeur@exemple.ci"
            />
          </div>
          {errors.email && <p className={ERROR}>{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="confirm-password" className={LABEL}>
            Nouveau mot de passe
          </label>
          <div className="relative">
            <Lock size={16} aria-hidden="true" className={FIELD_ICON} />
            <input
              id="confirm-password"
              {...register('password')}
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              className="input-field pl-10 pr-12"
              placeholder="Au moins 8 caractères"
            />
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
          <label htmlFor="confirm-password2" className={LABEL}>
            Confirmer le mot de passe
          </label>
          <div className="relative">
            <Lock size={16} aria-hidden="true" className={FIELD_ICON} />
            <input
              id="confirm-password2"
              {...register('password2')}
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              className="input-field pl-10"
              placeholder="Confirmez le mot de passe"
            />
          </div>
          {errors.password2 && <p className={ERROR}>{errors.password2.message}</p>}
        </div>
        <button type="submit" className="btn-primary w-full py-3" disabled={isSubmitting}>
          {isSubmitting ? 'Réinitialisation…' : 'Réinitialiser le mot de passe'}
        </button>
      </form>
    </AuthShell>
  )
}
