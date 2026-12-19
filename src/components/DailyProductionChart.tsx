import { useState } from 'react'
import { formatDay, formatLots, formatNumber } from '@/lib/format'
import type { ProductionDay } from '@/lib/types'
import { cn } from '@/lib/utils'

const TOOLTIP_ROWS = 5

interface DailyProductionChartProps {
  days: ProductionDay[]
  /** Shipment id -> full shipment code. */
  codes: Map<string, string>
  selectedDate: string
  onSelect: (date: string) => void
}

/** Clean axis values (0, 100, 200...) that cover `max` in about four steps. */
function axisTicks(max: number): number[] {
  const rough = Math.max(max, 4) / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((n) => n * magnitude).find((n) => n >= rough)!
  const count = Math.ceil(Math.max(max, 1) / step)
  return Array.from({ length: count + 1 }, (_, i) => i * step)
}

/** How many days share one date label, so labels never overlap on a phone. */
const labelEvery = (count: number) => (count <= 7 ? 1 : count <= 14 ? 3 : 5)

/** Pairs produced per day. Each column is a button that selects its day. */
export function DailyProductionChart({
  days,
  codes,
  selectedDate,
  onSelect,
}: DailyProductionChartProps) {
  const [active, setActive] = useState<string | null>(null)
  const ticks = axisTicks(Math.max(...days.map((d) => d.pairs)))
  const top = ticks[ticks.length - 1]
  const every = labelEvery(days.length)

  return (
    <div className="flex gap-2 pt-6">
      <div className="relative h-52 w-10 shrink-0" aria-hidden>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="text-muted-foreground absolute right-0 translate-y-1/2 text-xs tabular-nums"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {formatNumber(tick)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-52">
          {ticks.map((tick) => (
            <div
              key={tick}
              className="border-border absolute inset-x-0 border-t"
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}

          <div className="absolute inset-0 flex" role="group" aria-label="Pares produzidos por dia">
            {days.map((day, index) => {
              const selected = day.date === selectedDate
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${formatDay(day.date)}: ${formatNumber(day.pairs)} pares, ${formatLots(day.lots)}`}
                  className="hover:bg-muted/60 focus-visible:ring-ring relative flex h-full flex-1 cursor-pointer items-end justify-center rounded-sm outline-none focus-visible:ring-2"
                  onClick={() => onSelect(day.date)}
                  onPointerEnter={() => setActive(day.date)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(day.date)}
                  onBlur={() => setActive(null)}
                >
                  <span
                    className="relative block w-[calc(100%-2px)] max-w-6 rounded-t"
                    style={{
                      height: `${(day.pairs / top) * 100}%`,
                      backgroundColor: selected ? 'var(--viz-bar)' : 'var(--viz-bar-muted)',
                    }}
                  >
                    {/* Only the selected day is labeled; the rest is in the axis, tooltip and table */}
                    {selected && day.pairs > 0 && (
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-xs font-medium">
                        {formatNumber(day.pairs)}
                      </span>
                    )}
                  </span>
                  {active === day.date && (
                    <Tooltip day={day} codes={codes} side={index < days.length / 2 ? 'right' : 'left'} />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex pt-2" aria-hidden>
          {days.map((day, index) => (
            <div key={day.date} className="relative h-4 flex-1">
              {/* Counted from the end, so today always has its label */}
              {(days.length - 1 - index) % every === 0 && (
                <span
                  className={cn(
                    'absolute left-1/2 -translate-x-1/2 text-xs whitespace-nowrap tabular-nums',
                    day.date === selectedDate ? 'font-medium' : 'text-muted-foreground',
                  )}
                >
                  {formatDay(day.date)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Opens beside the column, so it never covers the bar being read. */
function Tooltip({
  day,
  codes,
  side,
}: {
  day: ProductionDay
  codes: Map<string, string>
  side: 'left' | 'right'
}) {
  const hidden = day.shipments.length - TOOLTIP_ROWS
  return (
    <span
      className={cn(
        'bg-popover text-popover-foreground pointer-events-none absolute top-0 z-10 block w-40 rounded-md border p-2 text-left text-xs shadow-md',
        side === 'right' ? 'left-full' : 'right-full',
      )}
    >
      <span className="text-muted-foreground block">{formatDay(day.date)}</span>
      <span className="block text-sm font-semibold">{formatNumber(day.pairs)} pares</span>
      {day.shipments.slice(0, TOOLTIP_ROWS).map((s) => (
        <span key={s.shipmentId} className="mt-1 flex justify-between gap-2">
          <span className="text-muted-foreground font-mono">{codes.get(s.shipmentId)}</span>
          <span className="font-medium tabular-nums">{formatNumber(s.pairs)}</span>
        </span>
      ))}
      {hidden > 0 && <span className="text-muted-foreground mt-1 block">e mais {hidden}</span>}
    </span>
  )
}
