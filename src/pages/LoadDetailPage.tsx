import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { EmptyState, PageHeader } from '@/components/PageHeader'
import { CircleAlert, PackagePlus, Send, Trash2, Truck, Undo2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/auth/context'
import { useConfirm } from '@/components/confirm/context'
import { InvoiceBox } from '@/components/InvoiceBox'
import { LoadStatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { formatDateTime, formatLots, formatNumber } from '@/lib/format'
import { normalizeShipmentCode } from '@/lib/shipmentCode'
import { hasRole, type Load, type LoadShipment, type ShipmentDetail, type ShipmentList } from '@/lib/types'
import { cn } from '@/lib/utils'

export function LoadDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const queryKey = ['load', id]
  const canInvoice = hasRole(user, ['OFFICE'])

  const { data: load, error } = useQuery({
    queryKey,
    queryFn: () => api<Load>(`/loads/${id}`),
    refetchInterval: 30_000,
  })

  const apply = useCallback(
    (updated: Load) => {
      queryClient.setQueryData(['load', id], updated)
      void queryClient.invalidateQueries({ queryKey: ['loads'] })
      void queryClient.invalidateQueries({ queryKey: ['shipments'] })
      void queryClient.invalidateQueries({ queryKey: ['shipment'] })
      void queryClient.invalidateQueries({ queryKey: ['load-candidates'] })
    },
    [queryClient, id],
  )

  const send = useMutation({
    mutationFn: () => api<Load>(`/loads/${id}/send`, { method: 'POST' }),
    onSuccess: (updated) => {
      apply(updated)
      toast.success('Carga enviada para o escritório emitir as NFs')
    },
  })
  const reopen = useMutation({
    mutationFn: () => api<Load>(`/loads/${id}/reopen`, { method: 'POST' }),
    onSuccess: apply,
  })
  const cancel = useMutation({
    mutationFn: () => api(`/loads/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['loads'] })
      toast.success('Carga cancelada; os lotes voltaram para concluídos')
      navigate('/loads', { replace: true })
    },
  })

  if (!load) {
    return error ? (
      <Alert variant="destructive">
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    ) : (
      <p className="text-muted-foreground">Carregando…</p>
    )
  }

  const building = load.status === 'BUILDING'
  const missingVolumes = load.shipments.filter((s) => !s.volumes)
  const overLimit = load.volumes > load.maxVolumes
  const anyInvoiced = load.shipments.some((s) => s.invoicedAt)
  const actionError = send.error ?? reopen.error ?? cancel.error

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Carga"
        titleAddon={<LoadStatusBadge status={load.status} />}
        description={`${
          load.sentAt
            ? `Enviada para NF em ${formatDateTime(load.sentAt)}`
            : `Criada em ${formatDateTime(load.createdAt)}`
        } por ${load.createdBy.name}`}
        backTo="/loads"
        backLabel="Voltar para cargas"
      />

      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
          <VolumeMeter volumes={load.volumes} max={load.maxVolumes} />
          <Figure label="Lotes" value={String(load.lotCount)} />
          <Figure label="Pares" value={formatNumber(load.pairs)} />
        </CardContent>
      </Card>

      {building && <AddToLoad load={load} onChanged={apply} />}

      {load.shipments.length === 0 && (
        <EmptyState icon={<Truck />} title="Carga vazia">
          Escolha acima os lotes concluídos que vão no caminhão.
        </EmptyState>
      )}

      {load.shipments.map((item) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-baseline gap-x-3">
              <Link
                to={`/shipments/${item.shipmentId}`}
                className="hover:text-brand-text font-mono text-lg"
              >
                {item.code}
              </Link>
              <span className="text-muted-foreground text-sm font-normal">
                {item.lots.length} de {formatLots(item.shipmentLotCount)} da remessa nesta carga
              </span>
            </CardTitle>
            {building && (
              <CardDescription>Toque no × para tirar um lote da carga.</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {building ? (
              <BuildingShipment loadId={load.id} item={item} onChanged={apply} />
            ) : (
              <InvoiceBox loadId={load.id} item={item} canInvoice={canInvoice} onChanged={apply} />
            )}
          </CardContent>
        </Card>
      ))}

      {actionError && (
        <Alert variant="destructive">
          <AlertDescription>{actionError.message}</AlertDescription>
        </Alert>
      )}

      {building ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="text-destructive"
            disabled={cancel.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: 'Cancelar esta carga?',
                description: 'Os lotes saem da carga e voltam para concluídos, prontos para outra carga.',
                confirmLabel: 'Cancelar carga',
                cancelLabel: 'Manter carga',
                destructive: true,
              })
              if (ok) cancel.mutate()
            }}
          >
            <Trash2 /> Cancelar carga
          </Button>
          <div className="flex flex-col items-end gap-1">
            <Button
              size="lg"
              className="h-12 text-base"
              disabled={
                send.isPending || load.lotCount === 0 || missingVolumes.length > 0 || overLimit
              }
              onClick={() => send.mutate()}
            >
              <Send /> Enviar para NF
            </Button>
            {load.lotCount > 0 && missingVolumes.length > 0 && (
              <span className="text-muted-foreground text-sm">
                Falta informar os volumes de {missingVolumes.map((s) => s.code).join(', ')}
              </span>
            )}
          </div>
        </div>
      ) : (
        load.status === 'AWAITING_INVOICE' &&
        !anyInvoiced && (
          <div>
            <Button variant="outline" disabled={reopen.isPending} onClick={() => reopen.mutate()}>
              <Undo2 /> Voltar para montagem
            </Button>
          </div>
        )
      )}
    </div>
  )
}

/** Boxes used out of what fits in the truck. */
function VolumeMeter({ volumes, max }: { volumes: number; max: number }) {
  const over = volumes > max
  const percent = Math.min(100, Math.round((volumes / max) * 100))
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-muted-foreground text-sm">Volumes no caminhão</span>
        <span className="text-2xl font-semibold">
          {volumes} <span className="text-muted-foreground text-base font-normal">de {max}</span>
        </span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={volumes}
        aria-label="Volumes no caminhão"
      >
        <div
          className={cn('h-full rounded-full', over ? 'bg-red-600' : 'bg-blue-600')}
          style={{ width: `${percent}%` }}
        />
      </div>
      {over && (
        <span className="flex items-center gap-1 text-sm font-medium text-red-700 dark:text-red-400">
          <CircleAlert className="size-4" /> Passou {volumes - max} do limite do caminhão. Retire
          algum lote.
        </span>
      )}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="sm:text-right">
      <div className="text-muted-foreground text-sm">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  )
}

/** A shipment with lots that are done and not in a truck yet. */
interface ReadyShipment {
  id: string
  code: string
  lots: { id: string; number: number; reference: string | null; pairs: number }[]
}

/**
 * Shipments that still have done lots to ship. The list route has no lots, so each shipment
 * with produced lots is read to find the ones that are DONE (not loaded or invoiced yet).
 */
async function fetchReadyShipments(): Promise<ReadyShipment[]> {
  const lists = await Promise.all(
    (['IN_PRODUCTION', 'COMPLETED'] as const).map((status) =>
      api<ShipmentList>(`/shipments?status=${status}`),
    ),
  )
  const produced = lists.flatMap((list) => list.items).filter((s) => s.doneLots > 0)
  const details = await Promise.all(produced.map((s) => api<ShipmentDetail>(`/shipments/${s.id}`)))
  return details
    .map((s) => ({ id: s.id, code: s.code, lots: s.lots.filter((lot) => lot.status === 'DONE') }))
    .filter((s) => s.lots.length > 0)
    .sort((a, b) => a.code.localeCompare(b.code))
}

/** Pick the done lots that go in the truck: whole shipments or single lots. */
function AddToLoad({ load, onChanged }: { load: Load; onChanged: (load: Load) => void }) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [filter, setFilter] = useState('')

  const { data: shipments, isLoading, error } = useQuery({
    queryKey: ['load-candidates'],
    queryFn: fetchReadyShipments,
  })

  const afterAdd = (updated: Load, message: string) => {
    onChanged(updated)
    setSelected(new Set())
    void queryClient.invalidateQueries({ queryKey: ['load-candidates'] })
    toast.success(message)
  }

  const addShipment = useMutation({
    mutationFn: (shipment: ReadyShipment) =>
      api<Load>(`/loads/${load.id}/shipments/${shipment.id}`, { method: 'POST' }),
    onSuccess: (updated, shipment) =>
      afterAdd(updated, `Lotes concluídos da remessa ${shipment.code} na carga`),
    onError: (e) => toast.error(e.message),
  })

  const addLots = useMutation({
    mutationFn: async (lotIds: string[]) => {
      // The API takes one lot per request
      let updated = load
      for (const lotId of lotIds) {
        updated = await api<Load>(`/loads/${load.id}/lots`, { method: 'POST', body: { lotId } })
      }
      return updated
    },
    onSuccess: (updated, lotIds) =>
      afterAdd(updated, `${lotIds.length} ${lotIds.length === 1 ? 'lote' : 'lotes'} na carga`),
    onError: (e) => {
      toast.error(e.message)
      void queryClient.invalidateQueries({ queryKey: ['load', load.id] })
      void queryClient.invalidateQueries({ queryKey: ['load-candidates'] })
    },
  })

  const busy = addShipment.isPending || addLots.isPending
  const wanted = normalizeShipmentCode(filter)
  const visible = (shipments ?? []).filter((s) => !wanted || s.code.includes(wanted))

  const toggle = (lotId: string) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(lotId)) next.delete(lotId)
      else next.add(lotId)
      return next
    })

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <CardTitle>Colocar na carga</CardTitle>
          <CardDescription>
            Lotes concluídos que ainda não saíram. Incompletos ficam de fora.
          </CardDescription>
        </div>
        {(shipments?.length ?? 0) > 5 && (
          <Input
            placeholder="Filtrar remessa"
            aria-label="Filtrar remessa"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-9 w-44 font-mono uppercase"
          />
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading && <p className="text-muted-foreground text-sm">Procurando lotes prontos…</p>}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
        {shipments && shipments.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Nenhum lote concluído esperando carga. Os lotes aparecem aqui quando a produção conclui.
          </p>
        )}

        {visible.map((shipment) => (
          <div key={shipment.id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono font-medium">{shipment.code}</span>
                <span className="text-muted-foreground text-sm">
                  {formatLots(shipment.lots.length)} ·{' '}
                  {formatNumber(shipment.lots.reduce((sum, lot) => sum + lot.pairs, 0))} pares
                </span>
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => addShipment.mutate(shipment)}
              >
                <PackagePlus /> Todos os lotes
              </Button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Lotes prontos da remessa ${shipment.code}`}>
              {shipment.lots.map((lot) => (
                <li key={lot.id}>
                  <label
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3 pl-2.5 text-sm transition-colors',
                      selected.has(lot.id) && 'border-brand bg-brand/10',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="accent-brand size-4"
                      checked={selected.has(lot.id)}
                      disabled={busy}
                      onChange={() => toggle(lot.id)}
                    />
                    <span className="font-mono">{lot.number}</span>
                    <span className="text-muted-foreground">{lot.pairs} pr</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {selected.size > 0 && (
          <div className="bg-card sticky bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 shadow-lg">
            <span className="text-sm">
              {selected.size} {selected.size === 1 ? 'lote selecionado' : 'lotes selecionados'}
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => setSelected(new Set())}>
                Limpar
              </Button>
              <Button disabled={busy} onClick={() => addLots.mutate([...selected])}>
                {addLots.isPending ? 'Colocando…' : 'Colocar na carga'}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Lots of one shipment in a load being built, and its volumes. */
function BuildingShipment({
  loadId,
  item,
  onChanged,
}: {
  loadId: string
  item: LoadShipment
  onChanged: (load: Load) => void
}) {
  const remove = useMutation({
    mutationFn: (lotId: string) => api<Load>(`/loads/${loadId}/lots/${lotId}`, { method: 'DELETE' }),
    onSuccess: onChanged,
    onError: (e) => toast.error(e.message),
  })

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2" aria-label={`Lotes da remessa ${item.code} nesta carga`}>
        {item.lots.map((lot) => (
          <li key={lot.id} className="flex items-center rounded-full border py-1 pr-1 pl-3 text-sm">
            <span className="font-mono">{lot.number}</span>
            <span className="text-muted-foreground ml-2">{lot.pairs} pr</span>
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-1 rounded-full"
              disabled={remove.isPending}
              onClick={() => remove.mutate(lot.id)}
              aria-label={`Tirar o lote ${lot.number} da carga`}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-6">
        <VolumesInput loadId={loadId} item={item} onChanged={onChanged} />
        <div>
          <div className="text-muted-foreground text-sm">Pares</div>
          <div className="text-lg font-semibold">{formatNumber(item.pairs)}</div>
        </div>
      </div>
    </div>
  )
}

/** Boxes of one shipment ("8 cx"), saved when the field loses focus or on Enter. */
function VolumesInput({
  loadId,
  item,
  onChanged,
}: {
  loadId: string
  item: LoadShipment
  onChanged: (load: Load) => void
}) {
  const saved = item.volumes === null ? '' : String(item.volumes)
  const [value, setValue] = useState(saved)
  useEffect(() => setValue(saved), [saved])

  const save = useMutation({
    mutationFn: (volumes: number) =>
      api<Load>(`/loads/${loadId}/shipments/${item.shipmentId}`, {
        method: 'PATCH',
        body: { volumes },
      }),
    onSuccess: onChanged,
    onError: (e) => {
      toast.error(e.message)
      setValue(saved)
    },
  })

  const commit = () => {
    if (value === saved) return
    const volumes = Number(value)
    if (Number.isInteger(volumes) && volumes >= 1 && volumes <= 999) save.mutate(volumes)
    else setValue(saved)
  }

  const id = `volumes-${item.shipmentId}`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Volumes (caixas)
      </label>
      <Input
        id={id}
        inputMode="numeric"
        maxLength={3}
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          }
        }}
        aria-invalid={!saved}
        className="h-11 w-24 text-lg"
      />
    </div>
  )
}
