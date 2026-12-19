import { useQueryClient } from '@tanstack/react-query'
import { EmptyState, PageHeader } from '@/components/PageHeader'
import { Pencil, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/auth/context'
import { IncompleteForm } from '@/components/IncompleteForm'
import { IncompleteReason } from '@/components/IncompleteReason'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatLots, formatStuckSince } from '@/lib/format'
import { hasRole, LOT_CLOSER_ROLES, type Lot } from '@/lib/types'
import { useIncompleteLots } from '@/lib/useIncompleteLots'

/** Every incomplete lot of every shipment, with the reason. Read by the customer too. */
export function IncompletePage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Lot | null>(null)
  const { data, error } = useIncompleteLots()
  const canEdit = hasRole(user, LOT_CLOSER_ROLES)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Lotes incompletos"
        description="Passaram pela esteira, mas ainda não podem ser enviados. Não contam como produzidos."
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {!data && !error && <p className="text-muted-foreground">Carregando…</p>}
      {data?.total === 0 && (
        <EmptyState icon={<CircleCheck />} title="Nenhum lote incompleto no momento">
          Tudo o que passou pela esteira foi concluído.
        </EmptyState>
      )}

      {data?.shipments.map((shipment) => (
        <Card key={shipment.id}>
          <CardHeader>
            <CardTitle>
              <Link
                to={`/shipments/${shipment.id}`}
                className="hover:text-brand-text font-mono text-lg"
              >
                {shipment.code}
              </Link>
            </CardTitle>
            <CardDescription>
              {shipment.doneLots} de {formatLots(shipment.lotCount)} prontos ·{' '}
              {shipment.incompleteLots}{' '}
              {shipment.incompleteLots === 1 ? 'incompleto' : 'incompletos'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y border-t">
              {shipment.lots.map((lot) => (
                <li
                  key={lot.id}
                  className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-3 sm:grid-cols-[11rem_1fr_auto] sm:items-center"
                >
                  <div>
                    <div className="font-mono font-medium">Lote {lot.number}</div>
                    {lot.incompleteSince && (
                      <div className="text-muted-foreground text-xs">
                        {formatStuckSince(lot.incompleteSince)}
                      </div>
                    )}
                  </div>
                  <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto">
                    <IncompleteReason lot={lot} />
                  </div>
                  {canEdit && (
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setEditing(lot)}
                      aria-label={`Alterar motivo do lote ${lot.number}`}
                    >
                      <Pencil /> Alterar
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}

      {editing && (
        <Dialog open onOpenChange={(open) => !open && setEditing(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Lote {editing.number}</DialogTitle>
            </DialogHeader>
            <IncompleteForm
              lot={editing}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                void queryClient.invalidateQueries({ queryKey: ['incomplete'] })
                void queryClient.invalidateQueries({ queryKey: ['shipment'] })
                toast.success('Motivo atualizado')
                setEditing(null)
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
