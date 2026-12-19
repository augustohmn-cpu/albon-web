import type { Lot } from '@/lib/types'

/** Always visible instead of on hover: phones and tablets have no cursor. */
export function IncompleteReason({ lot }: { lot: Lot }) {
  return (
    <div className="break-words whitespace-pre-line">
      {lot.incompleteNote ?? <span className="text-muted-foreground">Motivo não informado</span>}
      {lot.missingPairs !== null && (
        <span className="text-muted-foreground block text-sm">
          {lot.missingPairs === 1 ? 'Falta 1 par' : `Faltam ${lot.missingPairs} pares`} de {lot.pairs}
        </span>
      )}
    </div>
  )
}
