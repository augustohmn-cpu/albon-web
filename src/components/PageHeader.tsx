import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { LinkButton } from '@/components/LinkButton'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  /** Buttons and filters on the right; they wrap below the title on small screens. */
  actions?: ReactNode
  /** Shows a back arrow to this route. */
  backTo?: string
  backLabel?: string
  /** Extra content next to the title, e.g. a status badge. */
  titleAddon?: ReactNode
  className?: string
}

/** Same title block on every screen. */
export function PageHeader({
  title,
  description,
  actions,
  backTo,
  backLabel = 'Voltar',
  titleAddon,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-3', className)}>
      <div className="flex min-w-0 items-start gap-2">
        {backTo && (
          <LinkButton
            variant="ghost"
            size="icon-lg"
            to={backTo}
            aria-label={backLabel}
            title={backLabel}
            className="-ml-2 shrink-0"
          >
            <ArrowLeft />
          </LinkButton>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {titleAddon}
          </div>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Card-like frame for tables and lists, so they stand out from the dotted canvas. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('bg-card overflow-hidden rounded-xl border', className)}>{children}</div>
}

/** Friendly empty state. */
export function EmptyState({
  icon,
  title,
  children,
  className,
}: {
  icon?: ReactNode
  title?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'bg-card/50 text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center',
        className,
      )}
    >
      {icon && (
        <span className="bg-muted text-foreground mb-1 flex size-10 items-center justify-center rounded-full [&_svg]:size-5">
          {icon}
        </span>
      )}
      {title && <p className="text-foreground font-medium">{title}</p>}
      {children}
    </div>
  )
}
