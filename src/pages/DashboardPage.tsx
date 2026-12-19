import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/PageHeader'
import { ChartColumn, ChevronRight, Table as TableIcon, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DailyProductionChart } from '@/components/DailyProductionChart'
import { NativeSelect } from '@/components/FormField'
import { ProgressBar, ShipmentStatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/lib/api'
import { formatDay, formatLots, formatNumber } from '@/lib/format'
import type { ProductionDashboard, ProductionDay } from '@/lib/types'
import { useIncompleteLots } from '@/lib/useIncompleteLots'
import { cn } from '@/lib/utils'

const PERIODS = [7, 14, 30]
const REFRESH_MS = 30_000

/** Production numbers for the office and for viewers (e.g. the customer's manager). */
export function DashboardPage() {
  const [period, setPeriod] = useState(14)
  // null = follow today, even if the page stays open past midnight
  const [pickedDate, setPickedDate] = useState<string | null>(null)
  const [asTable, setAsTable] = useState(false)

  const { data, error, isPlaceholderData } = useQuery({
    queryKey: ['dashboard', period],
    queryFn: () => api<ProductionDashboard>(`/dashboard/production?days=${period}`),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })

  if (!data) {
    return error ? (
      <Alert variant="destructive">
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    ) : (
      <p className="text-muted-foreground">Carregando…</p>
    )
  }

  const { days } = data
  const today = days[days.length - 1]
  const yesterday = days[days.length - 2]
  const selected = days.find((d) => d.date === pickedDate) ?? today
  const isToday = selected.date === data.today
  const total = days.reduce((sum, d) => sum + d.pairs, 0)
  const codes = new Map(data.shipments.map((s) => [s.id, s.code]))
  const select = (date: string) => setPickedDate(date === data.today ? null : date)

  return (
    <div
      className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
    >
      <PageHeader
        title="Painel de produção"
        description="Conta só lotes completos, no dia em que foram concluídos. Atualiza sozinho."
        actions={
        <NativeSelect
          className="bg-card w-44"
          aria-label="Período"
          value={period}
          onChange={(e) => setPeriod(Number(e.target.value))}
        >
          {PERIODS.map((p) => (
            <option key={p} value={p}>
              Últimos {p} dias
            </option>
          ))}
        </NativeSelect>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            Não foi possível atualizar; os números podem estar desatualizados. {error.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="bg-card relative col-span-2 overflow-hidden rounded-xl border p-5 lg:col-span-1">
          <div
            aria-hidden
            className="from-brand/20 pointer-events-none absolute inset-0 bg-linear-to-br to-transparent to-60%"
          />
          <div className="relative">
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <span className="relative flex size-2">
                <span className="bg-brand absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" />
                <span className="bg-brand relative inline-flex size-2 rounded-full" />
              </span>
              Produzido hoje
            </div>
            <div className="mt-1 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl" data-testid="today-pairs">
              {formatNumber(today.pairs)}
              <span className="text-muted-foreground ml-2 text-xl font-normal">pares</span>
            </div>
          </div>
        </div>
        <Stat label="Lotes concluídos hoje" value={today.lots} />
        <Stat label="Pares ontem" value={yesterday.pairs} />
        <Stat label={`Pares em ${period} dias`} value={total} className="col-span-2 lg:col-span-1" />
      </div>

      <IncompleteSummary />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <CardTitle>Pares por dia</CardTitle>
            <CardDescription>Toque em um dia para ver as remessas dele.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => setAsTable((v) => !v)}>
            {asTable ? <ChartColumn /> : <TableIcon />}
            {asTable ? 'Ver gráfico' : 'Ver tabela'}
          </Button>
        </CardHeader>
        <CardContent>
          {asTable ? (
            <DaysTable days={days} />
          ) : (
            <DailyProductionChart
              days={days}
              codes={codes}
              selectedDate={selected.date}
              onSelect={select}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <CardTitle>
              Por remessa: {isToday ? 'hoje' : formatDay(selected.date)}
            </CardTitle>
            <CardDescription>
              Total de {formatNumber(selected.pairs)} pares · {formatLots(selected.lots)}
            </CardDescription>
          </div>
          {!isToday && (
            <Button variant="outline" onClick={() => setPickedDate(null)}>
              Voltar para hoje
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <ShipmentBars day={selected} shipments={data.shipments} />
        </CardContent>
      </Card>
    </div>
  )
}

/** Shortcut to the reasons; hidden when there is nothing stuck. */
function IncompleteSummary() {
  const { data } = useIncompleteLots()
  if (!data || data.total === 0) return null

  const shipments = data.shipments.length
  return (
    <Link
      to="/incomplete"
      className="bg-card flex items-center gap-3 rounded-xl border border-red-500/30 p-4 transition-colors hover:border-red-500/60"
    >
      <TriangleAlert className="size-5 shrink-0 text-red-700 dark:text-red-400" />
      <span className="flex-1">
        <strong>
          {formatLots(data.total)} {data.total === 1 ? 'incompleto' : 'incompletos'}
        </strong>{' '}
        em {shipments} {shipments === 1 ? 'remessa' : 'remessas'}
        <span className="text-muted-foreground block text-sm">Ver os motivos</span>
      </span>
      <ChevronRight className="text-muted-foreground size-5 shrink-0" />
    </Link>
  )
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className={cn('bg-card flex flex-col justify-end rounded-xl border p-4', className)}>
      <div className="text-muted-foreground text-sm">{label}</div>
      <div className="text-2xl font-semibold tabular-nums">{formatNumber(value)}</div>
    </div>
  )
}

/** Same numbers as the chart, newest day first. */
function DaysTable({ days }: { days: ProductionDay[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Dia</TableHead>
          <TableHead className="text-right">Pares</TableHead>
          <TableHead className="text-right">Lotes concluídos</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...days].reverse().map((day) => (
          <TableRow key={day.date}>
            <TableCell className="tabular-nums">{formatDay(day.date)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(day.pairs)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(day.lots)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Shipments of one day, largest first, next to each one's overall progress. */
function ShipmentBars({
  day,
  shipments,
}: {
  day: ProductionDay
  shipments: ProductionDashboard['shipments']
}) {
  if (day.shipments.length === 0) {
    return <p className="text-muted-foreground py-4">Nenhum par produzido neste dia.</p>
  }
  const max = Math.max(...day.shipments.map((s) => s.pairs), 1)

  return (
    <ul className="divide-y">
      {day.shipments.map(({ shipmentId, pairs, lots }) => {
        const shipment = shipments.find((s) => s.id === shipmentId)
        if (!shipment) return null
        return (
          <li
            key={shipmentId}
            className="grid gap-x-6 gap-y-2 py-3 sm:grid-cols-[8rem_1fr_14rem] sm:items-center"
          >
            <Link
              to={`/shipments/${shipmentId}`}
              className="hover:text-brand-text font-mono font-medium"
            >
              {shipment.code}
            </Link>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div
                  className="h-5 min-w-1 rounded-r"
                  style={{
                    width: `${(Math.max(pairs, 0) / max) * 100}%`,
                    backgroundColor: 'var(--viz-bar)',
                  }}
                />
              </div>
              <div className="w-28 shrink-0 text-right leading-tight">
                <div className="font-semibold tabular-nums">{formatNumber(pairs)} pares</div>
                <div className="text-muted-foreground text-xs">{formatLots(lots)}</div>
              </div>
            </div>
            <div className="flex flex-col items-start gap-1">
              <ShipmentStatusBadge status={shipment.status} />
              <ProgressBar done={shipment.donePairs} total={shipment.pairs} label="no total" />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
