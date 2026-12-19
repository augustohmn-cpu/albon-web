import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/auth/RequireAuth'
import { Layout } from '@/components/Layout'
import { HomePage } from '@/pages/HomePage'
import { IncompletePage } from '@/pages/IncompletePage'
import { InvoiceQueuePage } from '@/pages/InvoiceQueuePage'
import { LoadDetailPage } from '@/pages/LoadDetailPage'
import { LoadsPage } from '@/pages/LoadsPage'
import { LoginPage } from '@/pages/LoginPage'
import { NewShipmentPage } from '@/pages/NewShipmentPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { ShipmentDetailPage } from '@/pages/ShipmentDetailPage'
import { ShipmentsPage } from '@/pages/ShipmentsPage'
import { UsersPage } from '@/pages/UsersPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="incomplete" element={<IncompletePage />} />
          <Route path="shipments" element={<ShipmentsPage />} />
          <Route path="shipments/:id" element={<ShipmentDetailPage />} />
          <Route element={<RequireAuth roles={['OFFICE', 'WAREHOUSE']} />}>
            <Route path="shipments/new" element={<NewShipmentPage />} />
            <Route path="loads" element={<LoadsPage />} />
            <Route path="loads/:id" element={<LoadDetailPage />} />
          </Route>
          <Route element={<RequireAuth roles={['OFFICE']} />}>
            <Route path="invoices" element={<InvoiceQueuePage />} />
          </Route>
          <Route element={<RequireAuth roles={['ADMIN']} />}>
            <Route path="settings" element={<SettingsPage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
