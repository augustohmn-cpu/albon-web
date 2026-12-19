import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { FormField } from '@/components/FormField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import type { Lot, LotActionResult } from '@/lib/types'

interface IncompleteFormProps {
  lot: Lot
  onSaved: (result: LotActionResult) => void
  onCancel: () => void
}

/** Marks a lot as incomplete, or updates the reason of one that already is. */
export function IncompleteForm({ lot, onSaved, onCancel }: IncompleteFormProps) {
  const [note, setNote] = useState(lot.incompleteNote ?? '')
  const [missing, setMissing] = useState(lot.missingPairs ? String(lot.missingPairs) : '')

  const save = useMutation({
    mutationFn: () =>
      api<LotActionResult>(`/lots/${lot.id}/incomplete`, {
        method: 'POST',
        body: { note, missingPairs: missing ? Number(missing) : undefined },
      }),
    onSuccess: onSaved,
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormField
        id="incomplete-note"
        label="Por que o lote está incompleto?"
        hint="O cliente também vê este texto."
      >
        <textarea
          id="incomplete-note"
          required
          autoFocus
          rows={3}
          minLength={3}
          maxLength={300}
          placeholder="Ex.: sola estragada, aguardando capa do fornecedor"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full rounded-lg border bg-transparent px-2.5 py-2 text-base outline-none focus-visible:ring-3"
        />
      </FormField>
      <FormField
        id="incomplete-pairs"
        label="Pares faltando (opcional)"
        hint={`Deixe em branco se não souber. O lote tem ${lot.pairs} pares.`}
      >
        <Input
          id="incomplete-pairs"
          inputMode="numeric"
          maxLength={4}
          value={missing}
          onChange={(e) => setMissing(e.target.value.replace(/\D/g, ''))}
          className="h-11 w-32"
        />
      </FormField>

      {save.error && (
        <Alert variant="destructive">
          <AlertDescription>{save.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="lg"
          className="h-12 flex-1 text-base"
          disabled={note.trim().length < 3 || save.isPending}
        >
          {save.isPending
            ? 'Salvando…'
            : lot.status === 'INCOMPLETE'
              ? 'Salvar motivo'
              : 'Salvar como incompleto'}
        </Button>
        <Button type="button" variant="outline" size="lg" className="h-12" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
