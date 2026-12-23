import type { ReactNode } from 'react'

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="sticky top-0 z-10 -mx-4 px-4 md:-mx-8 md:px-8 bg-background/85 backdrop-blur-md flex flex-wrap items-end justify-between gap-4 pb-5 mb-7 border-b border-border/60 pt-4">
      <div className="min-w-0">
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed max-w-xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}
