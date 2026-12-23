import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthCard, AuthError } from '@/components/AuthCard'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')

  const requestResetMutation = useMutation({
    mutationFn: (email: string) =>
      apiFetch('/api/user/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) }),
    onSuccess: () => {
      setStep('code')
    },
  })

  const verifyCodeMutation = useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) =>
      apiFetch('/api/user/password-reset/verify', { method: 'POST', body: JSON.stringify({ email, code }) }),
    onSuccess: () => {
      navigate(`/reset-password?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`)
    },
  })

  function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return
    requestResetMutation.mutate(email)
  }

  function handleCodeSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !code) return
    verifyCodeMutation.mutate({ email, code })
  }

  if (step === 'code') {
    return (
      <AuthCard
        title="Entrez le code"
        description={<>Un code de vérification a été envoyé à <span className="font-medium text-foreground">{email}</span>.</>}
      >
        <form onSubmit={handleCodeSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="code">Code de vérification</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              required
              className="h-10 rounded-xl bg-background text-center tracking-[0.3em] font-mono text-base"
            />
          </div>

          {verifyCodeMutation.isError && (
            <AuthError>{(verifyCodeMutation.error as Error).message}</AuthError>
          )}

          <Button
            type="submit"
            className="w-full h-10 rounded-xl"
            disabled={verifyCodeMutation.isPending}
          >
            {verifyCodeMutation.isPending ? 'Vérification en cours…' : 'Vérifier le code'}
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-border/60 text-center text-sm">
          <button
            type="button"
            onClick={() => setStep('email')}
            className="text-primary hover:underline"
          >
            Modifier l'email
          </button>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Mot de passe oublié"
      description="Entrez votre adresse email pour recevoir un code de vérification."
    >
      <form onSubmit={handleRequestSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="votre@email.com"
            required
            className="h-10 rounded-xl bg-background"
          />
        </div>

        {requestResetMutation.isError && (
          <AuthError>{(requestResetMutation.error as Error).message}</AuthError>
        )}

        <Button
          type="submit"
          className="w-full h-10 rounded-xl"
          disabled={requestResetMutation.isPending}
        >
          {requestResetMutation.isPending ? 'Envoi en cours…' : 'Envoyer le code'}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-border/60 text-center text-sm text-muted-foreground">
        Vous vous souvenez de votre mot de passe ?{' '}
        <Link to="/login" className="text-primary font-medium hover:underline">
          Se connecter
        </Link>
      </div>
    </AuthCard>
  )
}
