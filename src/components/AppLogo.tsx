import { useId } from 'react'
import { cn } from '@/lib/utils'

/** ALBON mark: violet tile with a geometric "A". Same drawing as the favicon. */
export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: a hidden copy (e.g. the desktop sidebar) must not own the gradient
  const gradientId = useId()
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8 shrink-0', className)}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9b72f8" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${gradientId})`} />
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M16 6.5 24.8 25.5h-4.1l-1.8-4H13.1l-1.8 4H7.2L16 6.5Zm0 7.6-1.6 4.2h3.2L16 14.1Z"
      />
    </svg>
  )
}

/** Mark + name, with an optional second line. */
export function AppLogo({ subtitle, className }: { subtitle?: string; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="flex flex-col leading-tight">
        <span className="text-[0.95rem] font-semibold tracking-[0.08em]">ALBON</span>
        {subtitle && <span className="text-muted-foreground text-xs">{subtitle}</span>}
      </span>
    </span>
  )
}
