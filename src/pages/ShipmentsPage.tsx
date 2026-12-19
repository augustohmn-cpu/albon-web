import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/context'
import { NativeSelect } from '@/components/FormField'
import { ProgressBar, ShipmentStatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { LinkButton } from '@/components/LinkButton'
import { PageHeader, Panel } from '@/components/PageHeader'
import {
  hasRole,
  SHIPMENT_EDITOR_ROLES,
  SHIPMENT_STATUS_LABELS,
  type ShipmentList,
  type ShipmentStatus,
} from '@/lib/types'

const STATUSES = Object.keys(SHIPMENT_STATUS_LABELS) as ShipmentStatus[]

export function ShipmentsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  // Filters live in the URL: the back button and shared links keep them
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const search = params.get('q') ?? ''
  const page = Number(params.get('page') ?? '1')
  const [searchInput, setSearchInput] = useState(search)

  const updateParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  // Search as the user types, with a short pause
  useEffect(() => {
    if (searchInput === search) return
    const timer = setTimeout(() => updateParams({ q: searchInput.trim() }), 350)
    return () => clearTimeout(timer)
  })

  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (search) query.set('search', search)
  if (page > 1) query.set('page', String(page))

  const { data, isLoading, error } = useQuery({
    queryKey: ['shipments', status, search, page],
    queryFn: () => api<ShipmentList>(`/shipments?${query}`),
    placeholderData: keepPreviousData,
  })

  const canCreate = hasRole(user, SHIPMENT_EDITOR_ROLES)
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Remessas"
        description={data ? `${data.total} remessa(s)` : 'Carregando…'}
        actions={
          canCreate && (
            <LinkButton size="lg" className="h-10" to="/shipments/new">
              <Plus /> Nova remessa
            </LinkButton>
          )
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1 basis-64">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            placeholder="Remessa (ex.: 22/28) ou lote"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="bg-card h-10 pl-9"
            aria-label="Buscar remessa ou lote"
          />
        </div>
        <NativeSelect
          className="bg-card w-full sm:w-56"
          value={status}
          onChange={(e) => updateParams({ status: e.target.value })}
          aria-label="Filtrar por situação"
        >
          <option value="">Todas as situações</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {SHIPMENT_STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Remessa</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Lotes</TableHead>
              <TableHead>Pares prontos</TableHead>
              <TableHead className="hidden md:table-cell">Local</TableHead>
              <TableHead className="hidden sm:table-cell">Entrada</TableHead>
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
            {data?.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                  {search || status
                    ? 'Nenhuma remessa encontrada com esses filtros.'
                    : 'Nenhuma remessa cadastrada ainda.'}
                </TableCell>
              </TableRow>
            )}
            {data?.items.map((s) => (
              <TableRow
                key={s.id}
                className="cursor-pointer"
                onClick={() => navigate(`/shipments/${s.id}`)}
              >
                <TableCell className="font-mono font-medium">
                  <Link className="hover:text-brand-text" to={`/shipments/${s.id}`} onClick={(e) => e.stopPropagation()}>
                    {s.code}
                  </Link>
                </TableCell>
                <TableCell>
                  <ShipmentStatusBadge status={s.status} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {s.doneLots}/{s.lotCount}
                </TableCell>
                <TableCell>
                  <ProgressBar done={s.donePairs} total={s.pairs} label="pares" />
                </TableCell>
                <TableCell className="hidden md:table-cell">{s.location ?? '—'}</TableCell>
                <TableCell className="hidden sm:table-cell">{new Date(s.createdAt).toLocaleDateString('pt-BR')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => updateParams({ page: String(page - 1) })}
          >
            Anterior
          </Button>
          <span className="text-muted-foreground text-sm">
            Página {page} de {pageCount}
          </span>
          <Button
            variant="outline"
            disabled={page >= pageCount}
            onClick={() => updateParams({ page: String(page + 1) })}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  )
}
