import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Mail, CheckCircle2 } from 'lucide-react'
import { authService, getErrorMessage } from '@/services/api'
import { AuthShell } from '@/components/auth/AuthShell'
import { FormAlert } from '@/components/ui/FormAlert'

const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300'
const ERROR = 'mt-1.5 text-xs text-red-600 dark:text-red-400'
const LINK =
  'rounded font-medium text-primary-700 hover:underline dark:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
const FIELD_ICON = 'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500'

const schema = z.object({
  email: z.string().email('Email invalide'),
})

type Form = z.infer<typeof schema>

export default function PasswordResetPage() {
  const [sent, setSent] = useState(false)
  const [globalError, setGlobalError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: Form) => {
    setGlobalError('')
    try {
      await authService.requestPasswordReset(data.email.toLowerCase())
      setSent(true)
    } catch (err) {
      setGlobalError(getErrorMessage(err))
    }
  }

  const backToLogin = (
    <Link to="/auth/login" className={LINK}>
      ← Retour à la connexion
    </Link>
  )

  if (sent) {
    return (
      <AuthShell title="Vérifiez votre email" footer={backToLogin}>
        <div className="flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-green-200 bg-gradient-to-b from-white to-green-50 text-green-600 shadow-[inset_0_1px_0_#fff] dark:border-green-400/20 dark:from-green-400/15 dark:to-green-500/5 dark:text-green-300 dark:shadow-none">
            <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-4 text-pretty text-sm text-gray-600 dark:text-gray-400">
            Si un compte existe avec cette adresse, un code de réinitialisation vous a été
            envoyé. Il expire sous peu.
          </p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Réinitialiser le mot de passe"
      description="Saisissez votre email pour recevoir un code de réinitialisation."
      footer={backToLogin}
    >
      {globalError && <FormAlert tone="error">{globalError}</FormAlert>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reset-email" className={LABEL}>
            Email
          </label>
          <div className="relative">
            <Mail size={16} aria-hidden="true" className={FIELD_ICON} />
            <input
              id="reset-email"
              {...register('email')}
              type="email"
              autoComplete="email"
              className="input-field pl-10"
              placeholder="vendeur@exemple.ci"
            />
          </div>
          {errors.email && <p className={ERROR}>{errors.email.message}</p>}
        </div>
        <button type="submit" className="btn-primary w-full py-3" disabled={isSubmitting}>
          {isSubmitting ? 'Envoi…' : 'Envoyer le code'}
        </button>
      </form>
    </AuthShell>
  )
}
