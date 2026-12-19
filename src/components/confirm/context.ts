import { createContext, useContext } from 'react'

export interface ConfirmOptions {
  title: string
  description?: string
  /** Text of the button that goes ahead, named after the action ("Excluir lote"). */
  confirmLabel: string
  cancelLabel?: string
  /** Red confirm button for actions that delete or undo work. */
  destructive?: boolean
}

/** Opens the confirmation dialog and resolves true when the user goes ahead. */
export type Confirm = (options: ConfirmOptions) => Promise<boolean>

export const ConfirmContext = createContext<Confirm | null>(null)

export function useConfirm() {
  const confirm = useContext(ConfirmContext)
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>')
  return confirm
}
