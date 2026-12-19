import { useMutation } from '@tanstack/react-query'
import { PageHeader } from '@/components/PageHeader'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { isValidShipmentCode, MAX_LOT_NUMBER } from '@/lib/shipmentCode'
import type { SheetDraft, ShipmentDetail } from '@/lib/types'
import { LinkButton } from '@/components/LinkButton'
import { SheetPhotoReader } from '@/components/SheetPhotoReader'

interface LotRow {
  key: number
  number: string
  reference: string
  pairs: string
  /** Read from a photo and not checked yet: highlighted until the person edits it. */
  needsReview?: boolean
  issue?: string | null
}

let nextKey = 1
const emptyRow = (from?: LotRow): LotRow => ({
  key: nextKey++,
  // The next lot on the sheet is usually the following number with the same reference
  number: from && /^\d+$/.test(from.number) ? String(Number(from.number) + 1) : '',
  reference: from?.reference ?? '',
  pairs: '',
})

const toInt = (value: string) => (/^\d+$/.test(value) ? Number(value) : NaN)

export function NewShipmentPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [codeTouched, setCodeTouched] = useState(false)
  const [location, setLocation] = useState('')
  const [rows, setRows] = useState<LotRow[]>(() => [emptyRow()])
  const [sheetWarnings, setSheetWarnings] = useState<string[]>([])
  const [existingShipment, setExistingShipment] = useState<SheetDraft['existingShipment']>(null)
  const pairsInputs = useRef(new Map<number, HTMLInputElement>())

  const filledRows = rows.filter((r) => r.number || r.reference || r.pairs)
  const totalPairs = filledRows.reduce((sum, r) => sum + (toInt(r.pairs) || 0), 0)
  const codeValid = isValidShipmentCode(code)

  const rowError = (row: LotRow): string | null => {
    const number = toInt(row.number)
    const pairs = toInt(row.pairs)
    if (!(number >= 1 && number <= MAX_LOT_NUMBER)) return 'Número do lote inválido'
    if (!(pairs >= 1 && pairs <= 9999)) return 'Pares inválidos'
    if (filledRows.filter((r) => r.number === row.number).length > 1) return 'Lote repetido'
    return null
  }
  const hasRowErrors = filledRows.some((r) => rowError(r) !== null)
  const toReview = filledRows.filter((r) => r.needsReview).length

  /** Fills the form with a photo reading; lots already in the form are not repeated. */
  const applySheet = (draft: SheetDraft): string => {
    setExistingShipment(draft.existingShipment)
    if (draft.existingShipment) {
      setSheetWarnings([])
      return 'Remessa já cadastrada'
    }
    const notes = [...draft.warnings]
    const currentCode = code.trim().toUpperCase()
    if (draft.shipmentCode) {
      if (!currentCode) {
        setCode(draft.shipmentCode)
        setCodeTouched(true)
      } else if (currentCode !== draft.shipmentCode.toUpperCase()) {
        setSheetWarnings([
          `Esta foto é da remessa ${draft.shipmentCode}, mas o formulário está com ${currentCode}. Nada foi adicionado.`,
        ])
        return 'Outra remessa: nada adicionado'
      }
    }

    const numbers = new Set(filledRows.map((r) => r.number))
    const added: LotRow[] = []
    let repeated = 0
    for (const lot of draft.lots) {
      const number = lot.number?.toString() ?? ''
      if (number && numbers.has(number)) {
        repeated++
        continue
      }
      if (number) numbers.add(number)
      added.push({
        key: nextKey++,
        number,
        reference: lot.reference ?? '',
        pairs: lot.pairs?.toString() ?? '',
        needsReview: lot.needsReview,
        issue: lot.issue,
      })
    }
    if (repeated) {
      notes.push(`${repeated} lote(s) desta foto já estavam no formulário e não foram repetidos.`)
    }

    setRows((current) => {
      const kept = current.filter((r) => r.number || r.reference || r.pairs)
      const next = [...kept, ...added]
      return next.length ? next : [emptyRow()]
    })
    setSheetWarnings(notes)

    const review = added.filter((r) => r.needsReview).length
    if (added.length === 0) return 'Nenhum lote novo'
    return `${added.length} lote(s) lido(s)${review ? `, ${review} para conferir` : ''}`
  }

  const create = useMutation({
    mutationFn: () =>
      api<ShipmentDetail>('/shipments', {
        method: 'POST',
        body: {
          code,
          location: location || undefined,
          lots: filledRows.map((r) => ({
            number: toInt(r.number),
            reference: r.reference || undefined,
            pairs: toInt(r.pairs),
          })),
        },
      }),
    onSuccess: (shipment) => {
      toast.success(`Remessa ${shipment.code} cadastrada com ${shipment.lotCount} lote(s)`)
      navigate(`/shipments/${shipment.id}`, { replace: true })
    },
  })

  const updateRow = (key: number, field: keyof Omit<LotRow, 'key'>, value: string) =>
    setRows((current) =>
      current.map((r) =>
        r.key === key ? { ...r, [field]: value, needsReview: false, issue: null } : r,
      ),
    )

  const addRowAfter = (row: LotRow) => {
    const created = emptyRow(row)
    setRows((current) => {
      const index = current.findIndex((r) => r.key === row.key)
      return [...current.slice(0, index + 1), created, ...current.slice(index + 1)]
    })
    // Focus the pairs of the new row: number and reference are already suggested
    requestAnimationFrame(() => pairsInputs.current.get(created.key)?.focus())
  }

  const markChecked = (key: number) =>
    setRows((current) =>
      current.map((r) => (r.key === key ? { ...r, needsReview: false, issue: null } : r)),
    )

  const removeRow = (key: number) =>
    setRows((current) => (current.length > 1 ? current.filter((r) => r.key !== key) : current))

  const onPairsKeyDown = (e: KeyboardEvent<HTMLInputElement>, row: LotRow) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    addRowAfter(row)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setCodeTouched(true)
    if (!codeValid || filledRows.length === 0 || hasRowErrors) return
    create.mutate()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <PageHeader
        title="Nova remessa"
        description="Dados da ficha Lotes Por Remessa."
        backTo="/shipments"
        backLabel="Voltar para remessas"
      />

      <SheetPhotoReader onRead={applySheet} warnings={sheetWarnings} />

      {existingShipment && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              A remessa <strong className="font-mono">{existingShipment.code}</strong> já está
              cadastrada. Para incluir lotes que faltam, use a página dela.
            </span>
            <LinkButton variant="outline" to={`/shipments/${existingShipment.id}`}>
              Abrir remessa
            </LinkButton>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Dados da remessa</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="code"
            label="Código da remessa"
            hint={codeTouched && !codeValid ? 'Use o formato 135-22/28 ou 133-42/16A' : 'Ex.: 135-22/28'}
          >
            <Input
              id="code"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onBlur={() => setCodeTouched(true)}
              aria-invalid={codeTouched && !codeValid}
              className="h-10 font-mono uppercase"
            />
          </FormField>
          <FormField id="location" label="Local (opcional)" hint="Pallet ou lugar no almoxarifado">
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-10"
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Lotes</CardTitle>
          <span className="text-muted-foreground text-sm">
            {filledRows.length} lote(s) · {totalPairs.toLocaleString('pt-BR')} pares
            {toReview > 0 && (
              <span className="font-medium text-amber-700 dark:text-amber-300">
                {' '}
                · {toReview} para conferir
              </span>
            )}
          </span>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="text-muted-foreground hidden grid-cols-[1fr_1fr_1fr_auto] gap-2 px-1 text-xs font-medium sm:grid">
            <span>Número do lote</span>
            <span>Referência</span>
            <span>Pares</span>
            <span className="w-10" />
          </div>
          {rows.map((row, index) => {
            const filled = row.number || row.reference || row.pairs
            const error = filled ? rowError(row) : null
            return (
              <div
                key={row.key}
                className={
                  row.needsReview
                    ? '-mx-2 flex flex-col gap-1 rounded-lg bg-amber-500/10 p-2 ring-1 ring-amber-500/40'
                    : 'flex flex-col gap-1'
                }
              >
                <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                  <Input
                    inputMode="numeric"
                    placeholder="19959"
                    aria-label={`Número do lote, linha ${index + 1}`}
                    value={row.number}
                    onChange={(e) => updateRow(row.key, 'number', e.target.value.replace(/\D/g, ''))}
                    className="h-10 font-mono"
                  />
                  <Input
                    placeholder="KZ6277"
                    aria-label={`Referência, linha ${index + 1}`}
                    value={row.reference}
                    onChange={(e) => updateRow(row.key, 'reference', e.target.value.toUpperCase())}
                    className="h-10 font-mono"
                  />
                  <Input
                    ref={(el) => {
                      if (el) pairsInputs.current.set(row.key, el)
                      else pairsInputs.current.delete(row.key)
                    }}
                    inputMode="numeric"
                    placeholder="40"
                    aria-label={`Pares, linha ${index + 1}`}
                    value={row.pairs}
                    onChange={(e) => updateRow(row.key, 'pairs', e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => onPairsKeyDown(e, row)}
                    className="h-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    className="size-10"
                    disabled={rows.length === 1}
                    onClick={() => removeRow(row.key)}
                    aria-label={`Remover linha ${index + 1}`}
                  >
                    <Trash2 />
                  </Button>
                </div>
                {error && <p className="text-destructive text-xs">{error}</p>}
                {row.needsReview && (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      Confira com a ficha{row.issue ? `: ${row.issue}` : ' (leitura incerta)'}.
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => markChecked(row.key)}
                    >
                      <Check /> Está certo
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => addRowAfter(rows[rows.length - 1])}>
              <Plus /> Adicionar lote
            </Button>
            <span className="text-muted-foreground text-xs">
              Dica: aperte Enter no campo de pares para ir ao próximo lote.
            </span>
          </div>
        </CardContent>
      </Card>

      {create.error && (
        <Alert variant="destructive">
          <AlertDescription>{create.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end gap-3">
        <LinkButton variant="outline" size="lg" to="/shipments">
          Cancelar
        </LinkButton>
        <Button
          type="submit"
          size="lg"
          disabled={create.isPending || filledRows.length === 0 || hasRowErrors}
        >
          {create.isPending ? 'Salvando…' : `Cadastrar remessa`}
        </Button>
      </div>
    </form>
  )
}
