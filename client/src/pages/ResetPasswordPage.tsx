import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthCard, AuthError } from '@/components/AuthCard'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const email = searchParams.get('email')
  const code = searchParams.get('code')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [success, setSuccess] = useState(false)

  const resetPasswordMutation = useMutation({
    mutationFn: ({ email, code, newPassword }: { email: string; code: string; newPassword: string }) =>
      apiFetch('/api/user/password-reset/reset', { method: 'POST', body: JSON.stringify({ email, code, newPassword }) }),
    onSuccess: () => {
      setSuccess(true)
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !code || !password || password !== confirmPassword) return
    resetPasswordMutation.mutate({ email, code, newPassword: password })
  }

  if (!email || !code) {
    return (
      <AuthCard
        title="Lien invalide"
        description="Le lien de réinitialisation de mot de passe est invalide ou expiré."
      >
        <Button className="w-full h-10 rounded-xl" onClick={() => navigate('/forgot-password')}>
          Demander un nouveau code
        </Button>
      </AuthCard>
    )
  }

  if (success) {
    return (
      <AuthCard
        title="Mot de passe réinitialisé !"
        description="Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe."
      >
        <Button className="w-full h-10 rounded-xl" onClick={() => navigate('/login')}>
          Se connecter
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Réinitialiser le mot de passe" description="Entrez votre nouveau mot de passe.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">Nouveau mot de passe</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Votre nouveau mot de passe"
            required
            minLength={6}
            className="h-10 rounded-xl bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
          <Input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirmez votre nouveau mot de passe"
            required
            minLength={6}
            className="h-10 rounded-xl bg-background"
          />
        </div>

        {password && confirmPassword && password !== confirmPassword && (
          <AuthError>Les mots de passe ne correspondent pas.</AuthError>
        )}

        {resetPasswordMutation.isError && (
          <AuthError>{(resetPasswordMutation.error as Error).message}</AuthError>
        )}

        <Button
          type="submit"
          className="w-full h-10 rounded-xl"
          disabled={resetPasswordMutation.isPending || !!(password && confirmPassword && password !== confirmPassword)}
        >
          {resetPasswordMutation.isPending ? 'Réinitialisation en cours…' : 'Réinitialiser le mot de passe'}
        </Button>
      </form>
    </AuthCard>
  )
}
