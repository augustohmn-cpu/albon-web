import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/context'
import { DashboardPage } from './DashboardPage'

/** First screen of each role: the factory floor goes to the shipments, the others see the dashboard. */
export function HomePage() {
  const { user } = useAuth()
  if (!user) return null

  if (user.role === 'PRODUCTION' || user.role === 'WAREHOUSE') {
    return <Navigate to="/shipments" replace />
  }
  return <DashboardPage />
}
