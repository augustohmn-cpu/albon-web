import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/PageHeader'
import { Link } from 'react-router-dom'
import { InvoiceBox } from '@/components/InvoiceBox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import type { Load } from '@/lib/types'

/** Office: one row per shipment waiting for its invoice, oldest load first. */
export function InvoiceQueuePage() {
  const queryClient = useQueryClient()
  const { data: loads, error } = useQuery({
    queryKey: ['loads', 'AWAITING_INVOICE'],
    queryFn: () => api<Load[]>('/loads?status=AWAITING_INVOICE'),
    refetchInterval: 30_000,
  })

  const pending = (loads ?? [])
    .flatMap((load) => load.shipments.filter((s) => !s.invoicedAt).map((item) => ({ load, item })))
    .sort((a, b) => (a.load.sentAt ?? '').localeCompare(b.load.sentAt ?? ''))

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['loads'] })
    void queryClient.invalidateQueries({ queryKey: ['load'] })
    void queryClient.invalidateQueries({ queryKey: ['shipments'] })
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Fila de NF"
        description="Uma NF por remessa. Emita no sistema de notas e marque aqui."
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {!loads && !error && <p className="text-muted-foreground">Carregando…</p>}
      {loads && pending.length === 0 && (
        <EmptyState icon={<CircleCheck />} title="Nenhuma NF para emitir">
          Quando uma carga for enviada, as remessas dela aparecem aqui.
        </EmptyState>
      )}

      {pending.map(({ load, item }) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle>
              <Link
                to={`/shipments/${item.shipmentId}`}
                className="hover:text-brand-text font-mono text-lg"
              >
                {item.code}
              </Link>
            </CardTitle>
            <CardDescription>
              <Link to={`/loads/${load.id}`} className="underline-offset-4 hover:underline">
                Carga enviada em {load.sentAt ? formatDateTime(load.sentAt) : '—'}
              </Link>{' '}
              por {load.createdBy.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvoiceBox loadId={load.id} item={item} canInvoice onChanged={refresh} />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
