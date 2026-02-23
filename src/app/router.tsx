import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { LoginPage } from '@/features/auth/LoginPage'
import { AdminLayout } from '@/features/admin/AdminLayout'
import { HubsPage } from '@/features/master-data/HubsPage'
import { DriversPage } from '@/features/master-data/DriversPage'
import { VehiclesPage } from '@/features/master-data/VehiclesPage'
import { OrdersPage } from '@/features/orders/OrdersPage'
import { AllocationsPage } from '@/features/allocations/AllocationsPage'
import { InventoryPage } from '@/features/inventory/InventoryPage'
import { DriverLayout } from '@/features/driver/DriverLayout'
import { ShiftPage } from '@/features/driver/ShiftPage'
import { ShiftHistoryPage } from '@/features/driver/ShiftHistoryPage'

const FleetMapPage = lazy(() =>
  import('@/features/fleet-map/FleetMapPage').then((m) => ({ default: m.FleetMapPage }))
)
const DriverMapPage = lazy(() =>
  import('@/features/driver/DriverMapPage').then((m) => ({ default: m.DriverMapPage }))
)

function MapFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center text-muted-foreground">
      Loading map…
    </div>
  )
}

export const routes = [
  { path: '/login', element: <LoginPage /> },
  { path: '/', element: <Navigate to="/admin" replace /> },
  {
    element: <ProtectedRoute roles={['admin']} />,
    errorElement: (
      <ErrorBoundary>
        <div />
      </ErrorBoundary>
    ),
    children: [
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="fleet-map" replace /> },
          {
              path: 'fleet-map',
              element: (
                <Suspense fallback={<MapFallback />}>
                  <FleetMapPage />
                </Suspense>
              ),
            },
          { path: 'hubs', element: <HubsPage /> },
          { path: 'drivers', element: <DriversPage /> },
          { path: 'vehicles', element: <VehiclesPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'allocations', element: <AllocationsPage /> },
          { path: 'inventory', element: <InventoryPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute roles={['driver']} />,
    errorElement: (
      <ErrorBoundary>
        <div />
      </ErrorBoundary>
    ),
    children: [
      {
        path: '/driver',
        element: <DriverLayout />,
        children: [
          { index: true, element: <Navigate to="shift" replace /> },
          { path: 'shift', element: <ShiftPage /> },
          {
              path: 'map',
              element: (
                <Suspense fallback={<MapFallback />}>
                  <DriverMapPage />
                </Suspense>
              ),
            },
          { path: 'history', element: <ShiftHistoryPage /> },
        ],
      },
    ],
  },
  {
    path: '/unauthorized',
    element: (
      <div className="p-8 text-center">Access denied.</div>
    ),
  },
  { path: '*', element: <Navigate to="/" replace /> },
]

export const router = createBrowserRouter(routes)
