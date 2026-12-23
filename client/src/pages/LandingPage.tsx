import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { buttonVariants } from '@/components/ui/button'
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  Sparkle,
  BarChart3,
  Coins,
  MessageSquare,
  Check,
} from 'lucide-react'

const FEATURES = [
  {
    icon: Sparkle,
    title: 'Plusieurs modèles, un seul accès',
    text: 'Google, Groq, Mistral, NVIDIA et d’autres fournisseurs gratuits sont réunis derrière une seule API.',
  },
  {
    icon: ShieldCheck,
    title: 'Chaîne de secours automatique',
    text: 'Si un fournisseur tombe ou atteint sa limite, la requête passe au suivant sans rien changer à votre code.',
  },
  {
    icon: KeyRound,
    title: 'Compatible OpenAI',
    text: 'Une clé unique et une URL de base. Vos outils et bibliothèques OpenAI existants fonctionnent tout de suite.',
  },
  {
    icon: MessageSquare,
    title: 'Chat intégré',
    text: 'Un espace de discussion clair, avec blocs de code, pièces jointes et historique de vos conversations.',
  },
  {
    icon: BarChart3,
    title: 'Suivi d’usage',
    text: 'Requêtes, latence, jetons et erreurs par fournisseur dans un tableau de bord simple.',
  },
  {
    icon: Coins,
    title: 'Économie de tokens',
    text: 'Une option pour n’envoyer que les derniers messages au modèle et garder vos quotas plus longtemps.',
  },
]

const STEPS = [
  { n: '1', title: 'Créez votre compte', text: 'En moins d’une minute, sans carte bancaire.' },
  { n: '2', title: 'Copiez votre clé', text: 'Une clé unifiée et une URL compatible OpenAI.' },
  { n: '3', title: 'Discutez ou branchez votre app', text: 'Utilisez le chat ou connectez vos propres outils.' },
]

const STATS = [
  { value: '12+', label: 'modèles disponibles' },
  { value: '5+', label: 'fournisseurs pris en charge' },
  { value: '0', label: 'carte bancaire requise' },
]

const TESTIMONIALS = [
  {
    quote: 'La bascule automatique a remplacé trois intégrations que je devais maintenir.',
    name: 'Camille',
    role: 'Développeuse freelance',
  },
  {
    quote: 'La clé unique a baissé notre temps de connexion à zéro.',
    name: 'Karim',
    role: 'CTO',
  },
  {
    quote: 'Le chat intégré me permet d’expérimenter sans rien installer.',
    name: 'Awa',
    role: 'Étudiante en data',
  },
]

export default function LandingPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <div className="flex gap-1.5 items-center h-10 px-1">
          <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    )
  }

  if (user) return <Navigate to="/c/new" replace />

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-x-hidden">
      {/* Barre de navigation */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="size-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <Sparkles className="size-4" />
            </span>
            FreeLLM
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#fonctionnalites" className="hover:text-foreground transition-colors">Fonctionnalités</a>
            <a href="#fonctionnement" className="hover:text-foreground transition-colors">Comment ça marche</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Se connecter
            </Link>
            <Link to="/register" className={buttonVariants({ size: 'sm' }) + ' rounded-xl px-3'}>
              Créer un compte
            </Link>
          </div>
        </div>
      </header>

      {/* Héro */}
      <section className="relative overflow-hidden">
        {/* Fond style SaaS : halos colorés + grille subtile */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-muted/40 via-background to-background" />
          <div className="absolute -top-48 left-1/2 -translate-x-1/2 w-[820px] h-[520px] rounded-full bg-indigo-500/35 dark:bg-indigo-500/40 blur-3xl" />
          <div className="absolute top-8 -left-24 w-[420px] h-[420px] rounded-full bg-sky-400/35 dark:bg-sky-400/25 blur-3xl" />
          <div className="absolute top-16 -right-24 w-[460px] h-[460px] rounded-full bg-violet-500/35 dark:bg-violet-500/30 blur-3xl" />
          <div className="absolute top-[380px] left-1/3 w-[340px] h-[340px] rounded-full bg-emerald-400/25 dark:bg-emerald-400/20 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:64px_64px] opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,black_20%,transparent_75%)]" />
        </div>
        <div className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 pt-16 md:pt-24 pb-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Modèles gratuits · Sans carte bancaire
          </span>
          <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.08]">
            Un seul accès.
            <br className="hidden sm:block" />
            Tous vos modèles d’IA.
          </h1>
          <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            FreeLLM réunit plusieurs fournisseurs d’IA gratuits derrière une clé unique et une API
            compatible OpenAI. Si un modèle ne répond pas, le suivant prend le relais.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className={buttonVariants({ size: 'lg' }) + ' rounded-xl w-full sm:w-auto h-11 px-5'}
            >
              Commencer gratuitement
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/login"
              className={buttonVariants({ variant: 'outline', size: 'lg' }) + ' rounded-xl w-full sm:w-auto h-11 px-5'}
            >
              J’ai déjà un compte
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Gratuit. Aucune carte bancaire demandée.
          </p>

          {/* Aperçu de l'interface */}
          <div className="mt-14 mx-auto max-w-4xl rounded-2xl border border-border/60 bg-card/80 backdrop-blur-xl shadow-xl overflow-hidden text-left">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border/60 bg-muted/30">
              <span className="size-2.5 rounded-full bg-rose-400/70" />
              <span className="size-2.5 rounded-full bg-amber-400/70" />
              <span className="size-2.5 rounded-full bg-emerald-400/70" />
              <span className="ml-3 text-xs text-muted-foreground font-mono">POST /v1/chat/completions</span>
            </div>
            <div className="p-5 font-mono text-xs md:text-sm leading-relaxed overflow-x-auto">
              <p className="text-muted-foreground">// Une clé, une URL, tous les modèles</p>
              <p className="mt-2">
                <span className="text-muted-foreground">curl</span> https://api.exemple/v1/chat/completions \
              </p>
              <p className="pl-4">-H <span className="text-emerald-600 dark:text-emerald-400">"Authorization: Bearer flm_••••"</span> \</p>
              <p className="pl-4">-d <span className="text-emerald-600 dark:text-emerald-400">'{'{'} "model": "auto", "messages": [...] {'}'}'</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section id="fonctionnalites" className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
            Tout ce qu’il faut pour utiliser l’IA sans friction
          </h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Pensé pour les développeurs, les étudiants et les curieux.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm hover:border-border transition-colors"
            >
              <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="fonctionnement" className="border-y border-border/60 bg-muted/20">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-center">
            Comment ça marche
          </h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
                <div className="size-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                  {s.n}
                </div>
                <h3 className="mt-4 font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chiffres clés */}
      <section id="chiffres" className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
            Un outil simple, des résultats rapides
          </h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Gratuit pour commencer, extensible pour la suite.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm text-center"
            >
              <p className="text-3xl md:text-4xl font-semibold tracking-tight">{s.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Témoignages */}
      <section id="temoignages" className="border-t border-border/60 bg-muted/20">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-center">
            Les équipes qui ont migré
          </h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm flex flex-col gap-4">
                <p className="text-sm leading-relaxed text-foreground/90">{t.quote}</p>
                <div className="mt-auto border-t border-border/60 pt-4">
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24">
        <div className="relative rounded-3xl border border-border/60 bg-card p-8 md:p-12 text-center shadow-sm overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 opacity-70">
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-indigo-500/15 blur-3xl" />
          </div>
          <div className="relative">
          <h2 className="text-2xl md:text-4xl font-semibold tracking-tight">
            Prêt à discuter avec l’IA ?
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Créez votre compte et commencez en quelques secondes.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className={buttonVariants({ size: 'lg' }) + ' rounded-xl w-full sm:w-auto h-11 px-5'}
            >
              Créer un compte gratuit
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/login"
              className={buttonVariants({ variant: 'outline', size: 'lg' }) + ' rounded-xl w-full sm:w-auto h-11 px-5'}
            >
              Se connecter
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> Gratuit</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> Sans carte bancaire</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> API compatible OpenAI</span>
          </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <Sparkles className="size-3" />
            </span>
            <span className="font-medium text-foreground">FreeLLM</span>
          </div>
          <p>© {new Date().getFullYear()} FreeLLM — Christ Gottlieb MAYALA</p>
        </div>
      </footer>
    </div>
  )
}
