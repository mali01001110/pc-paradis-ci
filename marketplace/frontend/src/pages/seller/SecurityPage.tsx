import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck, ShieldOff, Check } from 'lucide-react'
import { authService, getErrorMessage } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { FormAlert } from '@/components/ui/FormAlert'
import { Badge } from '@/components/ui/Badge'

export default function SecurityPage() {
  const { seller } = useAuth()
  const queryClient = useQueryClient()

  // Change password
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwMessage, setPwMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // MFA
  const [mfaPassword, setMfaPassword] = useState('')
  const [mfaError, setMfaError] = useState('')

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      authService.changePassword({ current_password: currentPassword, new_password: newPassword }),
    onSuccess: () => {
      setPwMessage({ type: 'success', text: 'Mot de passe changé.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    },
    onError: (err) => setPwMessage({ type: 'error', text: getErrorMessage(err) }),
  })

  const enableMFAMutation = useMutation({
    mutationFn: () => authService.enableMFA(mfaPassword),
    onSuccess: () => {
      setMfaPassword('')
      setMfaError('')
      queryClient.invalidateQueries({ queryKey: ['me'] })
    },
    onError: (err) => setMfaError(getErrorMessage(err)),
  })

  const disableMFAMutation = useMutation({
    mutationFn: () => authService.disableMFA(mfaPassword),
    onSuccess: () => {
      setMfaPassword('')
      setMfaError('')
      queryClient.invalidateQueries({ queryKey: ['me'] })
    },
    onError: (err) => setMfaError(getErrorMessage(err)),
  })

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault()
    setPwMessage(null)
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: 'error', text: 'Les mots de passe ne correspondent pas.' })
      return
    }
    if (newPassword.length < 8) {
      setPwMessage({ type: 'error', text: 'Le mot de passe doit contenir au moins 8 caractères.' })
      return
    }
    changePasswordMutation.mutate()
  }

  const handleMFA = () => {
    setMfaError('')
    if (seller?.mfa_enabled) disableMFAMutation.mutate()
    else enableMFAMutation.mutate()
  }

  const mfaBusy = enableMFAMutation.isPending || disableMFAMutation.isPending

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl">
      <DashboardHeader
        title="Sécurité"
        description="Gérez votre mot de passe et l'authentification à deux facteurs."
      />

      <div className="space-y-6">
        {/* Change password */}
        <form onSubmit={handlePasswordSubmit} className="card p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound size={18} aria-hidden="true" className="text-primary-600 dark:text-primary-400" />
            <h2 className="font-display font-semibold text-gray-900 dark:text-white">Changer le mot de passe</h2>
          </div>

          {pwMessage && (
            <FormAlert tone={pwMessage.type === 'success' ? 'success' : 'error'} className="mb-0">
              {pwMessage.text}
            </FormAlert>
          )}

          <div>
            <label htmlFor="pw-current" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mot de passe actuel</label>
            <div className="relative">
              <input id="pw-current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input-field pr-10" placeholder="••••••••" />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPw}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-gray-500 transition-colors hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400 dark:hover:text-gray-200"
              >
                {showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pw-new" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nouveau mot de passe</label>
              <input id="pw-new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-field" placeholder="Au moins 8 caractères" />
            </div>
            <div>
              <label htmlFor="pw-confirm" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirmation</label>
              <input id="pw-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input-field" placeholder="Confirmez" />
            </div>
          </div>
          <button type="submit" className="btn-primary px-8 w-full sm:w-auto" disabled={changePasswordMutation.isPending}>
            {changePasswordMutation.isPending ? 'Modification…' : 'Changer le mot de passe'}
          </button>
        </form>

        {/* MFA */}
        <div className="card p-4 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              {seller?.mfa_enabled ? (
                <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-green-600 dark:text-green-400" />
              ) : (
                <ShieldOff size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-500" />
              )}
              <div>
                <h2 className="font-display font-semibold text-gray-900 dark:text-white">Authentification à deux facteurs</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {seller?.mfa_enabled
                    ? 'Activée : un code est envoyé par email à chaque connexion.'
                    : 'Désactivée : renforcez la sécurité de votre compte.'}
                </p>
              </div>
            </div>
            <Badge variant={seller?.mfa_enabled ? 'success' : 'warning'} className="flex-shrink-0">
              {seller?.mfa_enabled ? 'Activée' : 'Désactivée'}
            </Badge>
          </div>

          {mfaError && (
            <FormAlert tone="error" className="mb-0">
              {mfaError}
            </FormAlert>
          )}

          <div>
            <label htmlFor="mfa-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Mot de passe pour confirmer
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input id="mfa-password" type="password" value={mfaPassword} onChange={(e) => setMfaPassword(e.target.value)} className="input-field flex-1" placeholder="Votre mot de passe actuel" />
              <button
                type="button"
                onClick={handleMFA}
                disabled={mfaBusy || !mfaPassword}
                className={seller?.mfa_enabled ? 'btn-secondary inline-flex items-center gap-2' : 'btn-primary inline-flex items-center gap-2'}
              >
                {seller?.mfa_enabled ? <><ShieldOff size={15} /> Désactiver</> : <><Check size={15} /> Activer</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
