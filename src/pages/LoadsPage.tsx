import { useMutation, useQuery } from '@tanstack/react-query'
import { PageHeader, Panel } from '@/components/PageHeader'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LoadStatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/lib/api'
import { formatDateTime, formatNumber } from '@/lib/format'
import type { Load } from '@/lib/types'

/** Truck loads: built by the warehouse, invoiced by the office. */
export function LoadsPage() {
  const navigate = useNavigate()
  const { data: loads, isLoading, error } = useQuery({
    queryKey: ['loads'],
    queryFn: () => api<Load[]>('/loads'),
    refetchInterval: 30_000,
  })

  const create = useMutation({
    mutationFn: () => api<Load>('/loads', { method: 'POST' }),
    onSuccess: (load) => navigate(`/loads/${load.id}`),
  })

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Cargas"
        description="O que vai no caminhão para o cliente. Cada remessa da carga vira uma NF."
        actions={
          <Button size="lg" className="h-10" disabled={create.isPending} onClick={() => create.mutate()}>
            <Plus /> Nova carga
          </Button>
        }
      />

      {(error ?? create.error) && (
        <Alert variant="destructive">
          <AlertDescription>{(error ?? create.error)!.message}</AlertDescription>
        </Alert>
      )}

      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Carga</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="hidden md:table-cell">Remessas</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Lotes</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Pares</TableHead>
              <TableHead className="text-right">Volumes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground text-center">
                  Carregando…
                </TableCell>
              </TableRow>
            )}
            {loads?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                  Nenhuma carga ainda. Quando o cliente pedir remessas, crie uma nova carga.
                </TableCell>
              </TableRow>
            )}
            {loads?.map((load) => (
              <TableRow
                key={load.id}
                className="cursor-pointer"
                onClick={() => navigate(`/loads/${load.id}`)}
              >
                <TableCell>
                  <Link
                    to={`/loads/${load.id}`}
                    className="hover:text-brand-text font-medium"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {load.sentAt
                      ? `Enviada ${formatDateTime(load.sentAt)}`
                      : `Criada ${formatDateTime(load.createdAt)}`}
                  </Link>
                  <div className="text-muted-foreground text-xs">por {load.createdBy.name}</div>
                </TableCell>
                <TableCell>
                  <LoadStatusBadge status={load.status} />
                </TableCell>
                <TableCell className="hidden max-w-64 font-mono text-sm whitespace-normal md:table-cell">
                  {load.shipments.map((s) => s.code).join(', ') || '—'}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{load.lotCount}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatNumber(load.pairs)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {load.volumes} / {load.maxVolumes}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  )
}
