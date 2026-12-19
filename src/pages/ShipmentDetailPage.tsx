import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader, Panel } from '@/components/PageHeader'
import { Check, Ellipsis, LoaderCircle, Pencil, Play, Plus, Trash2, TriangleAlert, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/auth/context'
import { useConfirm } from '@/components/confirm/context'
import { FormField } from '@/components/FormField'
import { IncompleteForm } from '@/components/IncompleteForm'
import { LotStatusBadge, ProgressBar, ShipmentStatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/lib/api'
import { isValidShipmentCode } from '@/lib/shipmentCode'
import { cn } from '@/lib/utils'
import { IncompleteReason } from '@/components/IncompleteReason'
import {
  EDITABLE_LOT_STATUSES,
  hasRole,
  LOT_CLOSER_ROLES,
  SHIPMENT_EDITOR_ROLES,
  type Lot,
  type LotActionResult,
  type ShipmentDetail,
} from '@/lib/types'

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR') : '—'

export function ShipmentDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [editingShipment, setEditingShipment] = useState(false)
  const [editingLot, setEditingLot] = useState<Lot | 'new' | null>(null)
  const [incompleteLot, setIncompleteLot] = useState<Lot | null>(null)

  const queryKey = ['shipment', id]
  const { data: shipment, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => api<ShipmentDetail>(`/shipments/${id}`),
  })

  /** Other screens that show shipment progress. */
  const refreshLists = () => {
    void queryClient.invalidateQueries({ queryKey: ['shipments'] })
    void queryClient.invalidateQueries({ queryKey: ['incomplete'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  /** Shipment and lot edits return the updated shipment: put it straight in the cache. */
  const applyUpdate = (updated: ShipmentDetail) => {
    queryClient.setQueryData(queryKey, updated)
    refreshLists()
  }

  /** Lot actions return only the lot and the progress: read the shipment again. */
  const afterLotAction = (message: string) => {
    void queryClient.invalidateQueries({ queryKey })
    refreshLists()
    toast.success(message)
  }

  const start = useMutation({
    mutationFn: () => api<ShipmentDetail>(`/shipments/${id}/start`, { method: 'POST' }),
    onSuccess: (updated) => {
      applyUpdate(updated)
      toast.success(`Remessa ${updated.code} em produção (${updated.lotCount} lotes)`)
    },
    onError: (e) => toast.error(e.message),
  })

  const complete = useMutation({
    mutationFn: (lotId: string) =>
      api<LotActionResult>(`/lots/${lotId}/complete`, { method: 'POST' }),
    onSuccess: ({ lot, shipment: progress }) =>
      afterLotAction(
        `Lote ${lot.number} concluído · ${progress.doneLots} de ${progress.lotCount} prontos`,
      ),
    onError: (e) => toast.error(e.message),
  })

  const reopen = useMutation({
    mutationFn: (lotId: string) =>
      api<LotActionResult>(`/lots/${lotId}/reopen`, { method: 'POST' }),
    onSuccess: ({ lot }) => afterLotAction(`Lote ${lot.number} voltou para produção`),
    onError: (e) => toast.error(e.message),
  })

  const lotBusy = complete.isPending || reopen.isPending

  const removeLot = useMutation({
    mutationFn: (lotId: string) => api<ShipmentDetail>(`/lots/${lotId}`, { method: 'DELETE' }),
    onSuccess: (updated) => {
      applyUpdate(updated)
      toast.success('Lote excluído')
    },
    onError: (e) => toast.error(e.message),
  })

  const removeShipment = useMutation({
    mutationFn: () => api(`/shipments/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['shipments'] })
      toast.success(`Remessa ${shipment?.code} excluída`)
      navigate('/shipments', { replace: true })
    },
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>
  if (error || !shipment) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error?.message ?? 'Remessa não encontrada'}</AlertDescription>
      </Alert>
    )
  }

  const canEdit = hasRole(user, SHIPMENT_EDITOR_ROLES)
  const canProduce = hasRole(user, LOT_CLOSER_ROLES)
  const canStart = shipment.status === 'PENDING' && hasRole(user, ['OFFICE', 'WAREHOUSE'])
  const canDelete =
    hasRole(user, ['OFFICE']) &&
    shipment.status === 'PENDING' &&
    shipment.lots.every((l) => l.status === 'PENDING')
  const showActions = canEdit || canProduce

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={<span className="font-mono">{shipment.code}</span>}
        titleAddon={<ShipmentStatusBadge status={shipment.status} />}
        backTo="/shipments"
        backLabel="Voltar para remessas"
        actions={
          (canStart || canEdit || canDelete) && (
        <>
          {canStart && (
            <Button
              disabled={start.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: `Enviar a remessa ${shipment.code} para produção?`,
                  description: `Os ${shipment.lotCount} lotes entram na esteira e passam a poder ser concluídos.`,
                  confirmLabel: 'Enviar para produção',
                })
                if (ok) start.mutate()
              }}
            >
              <Play /> Enviar para produção
            </Button>
          )}
          {canEdit && (
            <Button variant="outline" onClick={() => setEditingShipment(true)}>
              <Pencil /> Editar remessa
            </Button>
          )}
          {canDelete && (
            <Button
              variant="destructive"
              disabled={removeShipment.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: `Excluir a remessa ${shipment.code}?`,
                  description: 'A remessa e todos os lotes dela são apagados. Não dá para desfazer.',
                  confirmLabel: 'Excluir remessa',
                  destructive: true,
                })
                if (ok) removeShipment.mutate()
              }}
            >
              <Trash2 /> Excluir
            </Button>
          )}
        </>
          )
        }
      />

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <Info label="Semana" value={String(shipment.week)} />
          <Info label="Local" value={shipment.location ?? '—'} />
          <Info label="Entrada" value={formatDate(shipment.createdAt)} />
          <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
            <span className="text-muted-foreground text-xs">Progresso</span>
            <ProgressBar done={shipment.donePairs} total={shipment.pairs} label="pares" />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Lotes{' '}
            <span className="text-muted-foreground text-sm font-normal">
              {shipment.doneLots} de {shipment.lotCount} prontos ·{' '}
              {shipment.incompleteLots > 0 &&
                `${shipment.incompleteLots} ${shipment.incompleteLots === 1 ? 'incompleto' : 'incompletos'} · `}
              {shipment.pairs.toLocaleString('pt-BR')} pares
            </span>
          </h2>
          {canEdit && shipment.status !== 'CLOSED' && (
            <Button variant="outline" onClick={() => setEditingLot('new')}>
              <Plus /> Incluir lote
            </Button>
          )}
        </div>

        <Panel>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead className="hidden sm:table-cell">Referência</TableHead>
                <TableHead className="text-right">Pares</TableHead>
                <TableHead>Situação</TableHead>
                {canProduce && <TableHead className="px-1 text-center sm:px-3">Pronto</TableHead>}
                {showActions && (
                  <TableHead>
                    <span className="sr-only">Ações</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {shipment.lots.map((lot) => {
                const editable = canEdit && EDITABLE_LOT_STATUSES.includes(lot.status)
                const onTheLine = lot.status === 'IN_PRODUCTION' || lot.status === 'INCOMPLETE'
                const reopenable = lot.status === 'DONE' || lot.status === 'INCOMPLETE'
                return (
                  <TableRow key={lot.id}>
                    <TableCell className="font-mono font-medium">{lot.number}</TableCell>
                    <TableCell className="hidden font-mono sm:table-cell">{lot.reference ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {lot.pairs}
                    </TableCell>
                    <TableCell className="max-w-80 min-w-28 whitespace-normal sm:min-w-36">
                      <LotStatusBadge status={lot.status} />
                      {lot.status === 'INCOMPLETE' && <IncompleteReason lot={lot} />}
                    </TableCell>
                    {canProduce && (
                      <TableCell className="w-16 px-1 text-center sm:px-3">
                        <DoneMark
                          lot={lot}
                          busy={complete.isPending && complete.variables === lot.id}
                          disabled={lotBusy}
                          onComplete={() => complete.mutate(lot.id)}
                        />
                      </TableCell>
                    )}
                    {showActions && (
                      <TableCell className="w-12 pr-1 pl-0 text-right sm:pr-2">
                        <LotMenu
                          lot={lot}
                          canIncomplete={canProduce && onTheLine}
                          canReopen={canProduce && reopenable}
                          canEdit={editable}
                          canRemove={editable && shipment.lots.length > 1}
                          disabled={lotBusy || removeLot.isPending}
                          onIncomplete={() => setIncompleteLot(lot)}
                          onReopen={async () => {
                            const ok = await confirm({
                              title: `Voltar o lote ${lot.number} para produção?`,
                              description: 'Ele deixa de contar como pronto e precisa ser concluído de novo.',
                              confirmLabel: 'Voltar para produção',
                            })
                            if (ok) reopen.mutate(lot.id)
                          }}
                          onEdit={() => setEditingLot(lot)}
                          onRemove={async () => {
                            const ok = await confirm({
                              title: `Excluir o lote ${lot.number}?`,
                              description: 'O lote sai desta remessa. Não dá para desfazer.',
                              confirmLabel: 'Excluir lote',
                              destructive: true,
                            })
                            if (ok) removeLot.mutate(lot.id)
                          }}
                        />
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Panel>
      </div>

      {editingShipment && (
        <EditShipmentDialog
          shipment={shipment}
          onSaved={applyUpdate}
          onClose={() => setEditingShipment(false)}
        />
      )}
      {editingLot && (
        <LotDialog
          shipment={shipment}
          lot={editingLot === 'new' ? null : editingLot}
          onSaved={applyUpdate}
          onClose={() => setEditingLot(null)}
        />
      )}
      {incompleteLot && (
        <Dialog open onOpenChange={(open) => !open && setIncompleteLot(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Lote {incompleteLot.number}</DialogTitle>
            </DialogHeader>
            <IncompleteForm
              lot={incompleteLot}
              onCancel={() => setIncompleteLot(null)}
              onSaved={({ lot }) => {
                afterLotAction(
                  incompleteLot.status === 'INCOMPLETE'
                    ? `Motivo do lote ${lot.number} atualizado`
                    : `Lote ${lot.number} marcado como incompleto`,
                )
                setIncompleteLot(null)
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function EditShipmentDialog({
  shipment,
  onSaved,
  onClose,
}: {
  shipment: ShipmentDetail
  onSaved: (s: ShipmentDetail) => void
  onClose: () => void
}) {
  const [code, setCode] = useState(shipment.code)
  const [location, setLocation] = useState(shipment.location ?? '')
  const codeEditable = shipment.status === 'PENDING'

  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = { location: location.trim() || null }
      if (codeEditable && code !== shipment.code) body.code = code
      return api<ShipmentDetail>(`/shipments/${shipment.id}`, { method: 'PATCH', body })
    },
    onSuccess: (updated) => {
      onSaved(updated)
      toast.success('Remessa atualizada')
      onClose()
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Editar remessa</DialogTitle>
            {!codeEditable && (
              <DialogDescription>
                O código não pode mais ser alterado porque a remessa já entrou em produção.
              </DialogDescription>
            )}
          </DialogHeader>
          <FormField id="edit-code" label="Código da remessa">
            <Input
              id="edit-code"
              required
              disabled={!codeEditable}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-invalid={!isValidShipmentCode(code)}
              className="font-mono uppercase"
            />
          </FormField>
          <FormField id="edit-location" label="Local" hint="Pallet ou lugar no almoxarifado">
            <Input id="edit-location" value={location} onChange={(e) => setLocation(e.target.value)} />
          </FormField>
          {save.error && (
            <Alert variant="destructive">
              <AlertDescription>{save.error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending || !isValidShipmentCode(code)}>
              {save.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LotDialog({
  shipment,
  lot,
  onSaved,
  onClose,
}: {
  shipment: ShipmentDetail
  lot: Lot | null
  onSaved: (s: ShipmentDetail) => void
  onClose: () => void
}) {
  const isNew = lot === null
  const lastLot = shipment.lots[shipment.lots.length - 1]
  const [number, setNumber] = useState(
    lot ? String(lot.number) : lastLot ? String(lastLot.number + 1) : '',
  )
  const [reference, setReference] = useState(lot?.reference ?? lastLot?.reference ?? '')
  const [pairs, setPairs] = useState(lot ? String(lot.pairs) : '')

  const save = useMutation({
    mutationFn: () => {
      const body = {
        number: Number(number),
        reference: reference.trim() || (isNew ? undefined : null),
        pairs: Number(pairs),
      }
      return isNew
        ? api<ShipmentDetail>(`/shipments/${shipment.id}/lots`, { method: 'POST', body })
        : api<ShipmentDetail>(`/lots/${lot.id}`, { method: 'PATCH', body })
    },
    onSuccess: (updated) => {
      onSaved(updated)
      toast.success(isNew ? `Lote ${number} incluído` : `Lote ${number} atualizado`)
      onClose()
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isNew ? 'Incluir lote' : `Editar lote ${lot.number}`}</DialogTitle>
          </DialogHeader>
          <FormField id="lot-number" label="Número do lote">
            <Input
              id="lot-number"
              required
              inputMode="numeric"
              value={number}
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))}
              className="font-mono"
            />
          </FormField>
          <FormField id="lot-reference" label="Referência">
            <Input
              id="lot-reference"
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              className="font-mono"
            />
          </FormField>
          <FormField id="lot-pairs" label="Pares">
            <Input
              id="lot-pairs"
              required
              autoFocus
              inputMode="numeric"
              value={pairs}
              onChange={(e) => setPairs(e.target.value.replace(/\D/g, ''))}
            />
          </FormField>
          {save.error && (
            <Alert variant="destructive">
              <AlertDescription>{save.error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending || !number || !pairs}>
              {save.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The tick of the paper sheet: one round target per lot. Open while the lot is on the
 * line, filled once it is done. Undoing lives in the menu, so a stray tap can't reopen a lot.
 */
function DoneMark({
  lot,
  busy,
  disabled,
  onComplete,
}: {
  lot: Lot
  busy: boolean
  disabled: boolean
  onComplete: () => void
}) {
  const ring = 'relative mx-auto flex size-7 items-center justify-center rounded-full'

  if (lot.status === 'DONE' || lot.status === 'IN_LOAD' || lot.status === 'INVOICED') {
    return (
      <span
        className={cn(ring, 'bg-emerald-600 text-white', lot.status !== 'DONE' && 'opacity-60')}
        title="Lote concluído"
      >
        <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
        <span className="sr-only">Lote {lot.number} concluído</span>
      </span>
    )
  }

  if (lot.status === 'PENDING') {
    return (
      <span
        className={cn(ring, 'border-border border border-dashed')}
        title="A remessa ainda não foi enviada para produção"
      >
        <span className="sr-only">Lote {lot.number} aguardando produção</span>
      </span>
    )
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onComplete}
      aria-label={`Concluir lote ${lot.number}`}
      title="Concluir lote"
      className={cn(
        ring,
        'border-muted-foreground/50 text-transparent border-2 transition-colors',
        // Keeps a finger-sized hit area on tablets around the smaller circle.
        "after:absolute after:-inset-2 after:content-['']",
        'hover:border-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-500',
        'focus-visible:ring-ring/50 focus-visible:border-emerald-500 focus-visible:text-emerald-500 focus-visible:ring-3 focus-visible:outline-none',
        'active:bg-emerald-600 active:text-white disabled:pointer-events-none disabled:opacity-50',
        busy && 'border-emerald-500 text-emerald-500',
      )}
    >
      {busy ? (
        <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden />
      ) : (
        <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
      )}
    </button>
  )
}

/** Everything else a lot can go through, behind one button in the same place on every row. */
function LotMenu({
  lot,
  canIncomplete,
  canReopen,
  canEdit,
  canRemove,
  disabled,
  onIncomplete,
  onReopen,
  onEdit,
  onRemove,
}: {
  lot: Lot
  canIncomplete: boolean
  canReopen: boolean
  canEdit: boolean
  canRemove: boolean
  disabled: boolean
  onIncomplete: () => void
  onReopen: () => void
  onEdit: () => void
  onRemove: () => void
}) {
  if (!canIncomplete && !canReopen && !canEdit) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-lg" disabled={disabled} aria-label={`Mais ações do lote ${lot.number}`} />
        }
      >
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {canIncomplete && (
          <DropdownMenuItem onClick={onIncomplete}>
            <TriangleAlert />
            {lot.status === 'INCOMPLETE' ? 'Editar motivo' : 'Marcar como incompleto'}
          </DropdownMenuItem>
        )}
        {canReopen && (
          <DropdownMenuItem onClick={onReopen}>
            <Undo2 /> Voltar para produção
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem onClick={onEdit}>
            <Pencil /> Editar lote
          </DropdownMenuItem>
        )}
        {canEdit && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" disabled={!canRemove} onClick={onRemove}>
              <Trash2 /> Excluir lote
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
