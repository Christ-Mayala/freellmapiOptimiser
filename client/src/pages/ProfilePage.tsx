/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SectionHeader } from '@/components/page-header'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/contexts/AuthContext'
import type { User } from '@/contexts/AuthContext'
import {
  User as UserIcon,
  Mail,
  Lock,
  Moon,
  ShieldCheck,
  LogOut,
  FileText,
  Check,
  Pencil,
  AlertCircle,
  ArrowRight,
} from 'lucide-react'

function initialsOf(name: string, email: string): string {
  const source = (name || email || '?').trim()
  const parts = source.split(/[\s.@_-]+/).filter(Boolean)
  const letters = parts.slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('')
  return letters || source[0].toUpperCase()
}

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
      <div className="flex items-start gap-3 px-5 pt-5 pb-4">
        <div className="shrink-0 size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description && (
            <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
          )}
        </div>
      </div>
      <div className="px-5 pb-5">{children}</div>
    </section>
  )
}

function PreferenceRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm leading-tight">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)

  // Preferences state
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('theme')
    return stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches)
  })
  const [tokenSaver, setTokenSaver] = useState(() => localStorage.getItem('tokenSaver') === 'true')

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setEmail(user.email || '')
    }
  }, [user])

  // Persist preferences
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem('tokenSaver', String(tokenSaver))
  }, [tokenSaver])

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name?: string; email?: string; password?: string }) =>
      apiFetch('/api/user/profile', { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: (data) => {
      updateUser(data as User)
      setIsEditing(false)
      setPassword('')
      setConfirmPassword('')
      setFormError('')
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
    onError: (err) => {
      setFormError((err as Error).message || 'La sauvegarde a échoué.')
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => apiFetch('/api/user/logout', { method: 'POST' }),
    onSuccess: () => {
      logout()
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')

    if (password && password !== confirmPassword) {
      setFormError('Les mots de passe ne correspondent pas.')
      return
    }

    const data: Record<string, unknown> = {}
    if (name !== user?.name) data.name = name
    if (email !== user?.email) data.email = email
    if (password) data.password = password

    updateProfileMutation.mutate(data)
  }

  function cancelEdit() {
    setIsEditing(false)
    setName(user?.name || '')
    setEmail(user?.email || '')
    setPassword('')
    setConfirmPassword('')
    setFormError('')
  }

  return (
    <div>
      <SectionHeader
        title="Mon Compte"
        description="Gérez vos informations personnelles et votre compte."
      />

      <div className="space-y-5">
        {/* Carte profil */}
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5">
            <div className="shrink-0 size-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-xl font-semibold tracking-tight">
              {initialsOf(user?.name || '', user?.email || '')}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold tracking-tight truncate">
                {user?.name || 'Utilisateur'}
              </h2>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1 min-w-0">
                <Mail className="size-3.5 shrink-0" />
                <span className="truncate">{user?.email || '—'}</span>
              </p>
            </div>
            {!isEditing && (
              <Button variant="outline" className="sm:shrink-0 gap-2" onClick={() => setIsEditing(true)}>
                <Pencil className="size-3.5" />
                Modifier le profil
              </Button>
            )}
          </div>
        </div>

        {/* Informations personnelles */}
        <SectionCard
          icon={<UserIcon className="size-4" />}
          title="Informations personnelles"
          description="Mettez à jour vos informations de profil."
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nom complet</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!isEditing}
                placeholder="Votre nom complet"
                className="h-10 rounded-xl bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!isEditing}
                placeholder="votre@email.com"
                className="h-10 rounded-xl bg-background"
              />
            </div>

            {isEditing && (
              <>
                <Separator className="my-1" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="flex items-center gap-1.5">
                      <Lock className="size-3.5 text-muted-foreground" />
                      Nouveau mot de passe
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Optionnel"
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
                      placeholder="Retapez le mot de passe"
                      minLength={6}
                      className="h-10 rounded-xl bg-background"
                    />
                  </div>
                </div>
              </>
            )}

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive px-3 py-2.5 text-sm">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {saved && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-2.5 text-sm">
                <Check className="size-4 shrink-0" />
                <span>Profil enregistré.</span>
              </div>
            )}

            {isEditing && (
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  Annuler
                </Button>
                <Button type="submit" disabled={updateProfileMutation.isPending}>
                  {updateProfileMutation.isPending ? 'Sauvegarde…' : 'Sauvegarder'}
                </Button>
              </div>
            )}
          </form>
        </SectionCard>

        {/* Préférences */}
        <SectionCard
          icon={<Moon className="size-4" />}
          title="Préférences"
          description="Personnalisez votre expérience."
        >
          <div className="space-y-3">
            <PreferenceRow
              title="Mode sombre"
              description="Utiliser le thème sombre."
              checked={darkMode}
              onChange={setDarkMode}
            />
            <PreferenceRow
              title="Économie de tokens"
              description="N'envoyer que les 8 derniers messages au modèle."
              checked={tokenSaver}
              onChange={setTokenSaver}
            />
          </div>
        </SectionCard>

        {/* Présentation */}
        <SectionCard
          icon={<FileText className="size-4" />}
          title="Présentation"
          description="Découvrez mon parcours et mes compétences."
        >
          <button
            type="button"
            onClick={() => navigate('/profile/presentation')}
            className="group w-full flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/20 hover:bg-accent/60 px-4 py-3 text-left transition-colors"
          >
            <span className="text-sm font-medium">Voir ma présentation</span>
            <ArrowRight className="size-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
          </button>
        </SectionCard>

        {/* Sécurité */}
        <SectionCard
          icon={<ShieldCheck className="size-4" />}
          title="Sécurité"
          description="Gérez la sécurité de votre compte."
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3">
            <div className="min-w-0">
              <p className="font-medium text-sm">Déconnexion</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Se déconnecter de votre compte sur cet appareil.
              </p>
            </div>
            <Button
              variant="destructive"
              className="gap-2 sm:shrink-0"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="size-3.5" />
              {logoutMutation.isPending ? 'Déconnexion…' : 'Se déconnecter'}
            </Button>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
