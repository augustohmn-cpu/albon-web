import {
  LOAD_STATUS_LABELS,
  LOT_STATUS_LABELS,
  SHIPMENT_STATUS_LABELS,
  type LoadStatus,
  type LotStatus,
  type ShipmentStatus,
} from '@/lib/types'
import { cn } from '@/lib/utils'

const TONE = {
  amber: 'bg-amber-500/12 text-amber-800 ring-amber-600/25 before:bg-amber-500 dark:text-amber-300',
  blue: 'bg-sky-500/12 text-sky-800 ring-sky-600/25 before:bg-sky-500 dark:text-sky-300',
  green: 'bg-emerald-500/12 text-emerald-800 ring-emerald-600/25 before:bg-emerald-500 dark:text-emerald-300',
  red: 'bg-red-500/12 text-red-800 ring-red-600/25 before:bg-red-500 dark:text-red-300',
  violet: 'bg-violet-500/12 text-violet-800 ring-violet-600/25 before:bg-violet-500 dark:text-violet-300',
  muted: 'bg-muted text-muted-foreground ring-border before:bg-muted-foreground/60',
}

// Same colors across the app: waiting = amber, working = blue, done = green, problem = red
const SHIPMENT_COLORS: Record<ShipmentStatus, string> = {
  PENDING: TONE.amber,
  IN_PRODUCTION: TONE.blue,
  COMPLETED: TONE.green,
  CLOSED: TONE.muted,
}

const LOT_COLORS: Record<LotStatus, string> = {
  PENDING: TONE.amber,
  IN_PRODUCTION: TONE.blue,
  DONE: TONE.green,
  INCOMPLETE: TONE.red,
  IN_LOAD: TONE.violet,
  INVOICED: TONE.muted,
}

const LOAD_COLORS: Record<LoadStatus, string> = {
  BUILDING: TONE.amber,
  AWAITING_INVOICE: TONE.violet,
  INVOICED: TONE.muted,
}

// A dot before the label, like the service status on Railway
const base =
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset before:size-1.5 before:shrink-0 before:rounded-full'

export function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  return <span className={cn(base, SHIPMENT_COLORS[status])}>{SHIPMENT_STATUS_LABELS[status]}</span>
}

export function LoadStatusBadge({ status }: { status: LoadStatus }) {
  return <span className={cn(base, LOAD_COLORS[status])}>{LOAD_STATUS_LABELS[status]}</span>
}

export function LotStatusBadge({ status }: { status: LotStatus }) {
  return <span className={cn(base, LOT_COLORS[status])}>{LOT_STATUS_LABELS[status]}</span>
}

/** Produced pairs out of the total, as a bar with numbers. */
export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div className="flex min-w-32 flex-col gap-1">
      <div className="bg-muted h-2 overflow-hidden rounded-full">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-muted-foreground text-xs">
        {done.toLocaleString('pt-BR')} de {total.toLocaleString('pt-BR')} {label} ({percent}%)
      </span>
    </div>
  )
}
