import { useMutation } from '@tanstack/react-query'
import { Check, Copy, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm/context'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { formatDateTime, formatLots, formatNumber, lotList } from '@/lib/format'
import type { Load, LoadShipment } from '@/lib/types'

interface InvoiceBoxProps {
  loadId: string
  item: LoadShipment
  /** Only the office marks invoices; the warehouse just sees the state. */
  canInvoice: boolean
  onChanged: (load: Load) => void
}

/** One shipment of a load = one invoice: what to type in the invoice system, then mark it. */
export function InvoiceBox({ loadId, item, canInvoice, onChanged }: InvoiceBoxProps) {
  const confirm = useConfirm()
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [copied, setCopied] = useState(false)
  const url = `/loads/${loadId}/shipments/${item.shipmentId}/invoice`

  const mark = useMutation({
    mutationFn: () => api<Load>(url, { method: 'POST', body: { invoiceNumber } }),
    onSuccess: (load) => {
      toast.success(`NF da remessa ${item.code} marcada como emitida`)
      onChanged(load)
    },
  })
  const undo = useMutation({
    mutationFn: () => api<Load>(url, { method: 'DELETE' }),
    onSuccess: (load) => {
      toast.success(`NF da remessa ${item.code} desfeita`)
      onChanged(load)
    },
  })

  const copyLots = async () => {
    try {
      await navigator.clipboard.writeText(lotList(item.lots))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar. Selecione os números e copie à mão.')
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    mark.mutate()
  }

  const error = mark.error ?? undo.error

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <Figure label="Lotes" value={String(item.lots.length)} />
        <Figure label="Pares" value={formatNumber(item.pairs)} />
        <Figure label="Volumes" value={item.volumes === null ? '—' : String(item.volumes)} />
      </div>

      <div className="bg-muted/50 rounded-md p-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-xs">
            {formatLots(item.lots.length)} para marcar no sistema de notas
          </span>
          <Button variant="ghost" size="sm" onClick={() => void copyLots()}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
        <p className="font-mono text-sm break-words select-all">{lotList(item.lots)}</p>
      </div>

      {item.invoicedAt ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-green-100 p-3 text-green-900 dark:bg-green-950 dark:text-green-100">
          <span>
            <strong>{item.invoiceNumber ? `NF ${item.invoiceNumber}` : 'NF emitida'}</strong>
            {' · '}marcada por {item.invoicedBy?.name ?? '—'} em {formatDateTime(item.invoicedAt)}
          </span>
          {canInvoice && (
            <Button
              variant="outline"
              size="sm"
              disabled={undo.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: `Desfazer a NF da remessa ${item.code}?`,
                  description: 'A remessa volta para a fila de NF e o número informado é apagado.',
                  confirmLabel: 'Desfazer NF',
                  destructive: true,
                })
                if (ok) undo.mutate()
              }}
            >
              <Undo2 /> Desfazer
            </Button>
          )}
        </div>
      ) : canInvoice ? (
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            Número da NF (opcional)
            <Input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              maxLength={30}
              className="h-10 w-40"
              aria-label={`Número da NF da remessa ${item.code}`}
            />
          </label>
          <Button type="submit" size="lg" className="h-10" disabled={mark.isPending}>
            <Check /> Marcar NF emitida
          </Button>
        </form>
      ) : (
        <p className="text-muted-foreground text-sm">Aguardando o escritório emitir a NF.</p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  )
}
