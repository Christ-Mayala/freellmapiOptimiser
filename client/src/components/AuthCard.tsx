import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center gap-2">
          <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Sparkles className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">{description}</p>
          )}
        </div>
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
          {children}
        </div>
      </div>
    </div>
  )
}

export function AuthError({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/10 text-destructive px-3 py-2.5 text-sm">
      {children}
    </div>
  )
}
