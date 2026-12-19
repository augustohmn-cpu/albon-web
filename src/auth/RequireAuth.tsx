import { Navigate, Outlet } from 'react-router-dom'
import { hasRole, type Role } from '@/lib/types'
import { useAuth } from './context'

/** Only lets signed-in users through (and, when given, only those roles; ADMIN always passes). */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="text-muted-foreground p-6 text-center">Carregando…</div>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (roles && !hasRole(user, roles)) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
