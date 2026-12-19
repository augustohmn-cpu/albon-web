import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { IncompleteLots } from './types'

/** Shared by the dashboard and the incomplete lots page, so both always agree. */
export function useIncompleteLots() {
  return useQuery({
    queryKey: ['incomplete'],
    queryFn: () => api<IncompleteLots>('/lots/incomplete'),
    refetchInterval: 30_000,
  })
}
