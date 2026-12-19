export const formatNumber = (value: number) => value.toLocaleString('pt-BR')

/** "2026-11-30" -> "30/11". Plain text on purpose: `new Date` would shift the day by time zone. */
export const formatDay = (date: string) => {
  const [, month, day] = date.split('-')
  return `${day}/${month}`
}

export const formatLots = (count: number) => `${formatNumber(count)} ${count === 1 ? 'lote' : 'lotes'}`

/** "Desde 28/11 (há 3 dias)", counting calendar days. */
export function formatStuckSince(iso: string) {
  const since = new Date(iso)
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((midnight(new Date()) - midnight(since)) / (24 * 60 * 60 * 1000))
  if (days <= 0) return 'Desde hoje'
  const date = since.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `Desde ${date} (${days === 1 ? 'ontem' : `há ${days} dias`})`
}

/** "04/12 15:30" in the factory clock. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

/** "19956, 19957, 19958": the lots to mark in the invoice system. */
export const lotList = (lots: { number: number }[]) => lots.map((lot) => lot.number).join(', ')
