import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RefreshCw } from 'lucide-react'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Driver, Vehicle, Order } from '@/types'
import { lazy, Suspense } from 'react'

const ALL_VALUE = '__all__'
const REFRESH_INTERVAL_MS = 30_000

const FleetMapInner = lazy(() => import('./FleetMapInner').then((m) => ({ default: m.FleetMapInner })))

const REFRESH_INTERVAL_SEC = REFRESH_INTERVAL_MS / 1000

function useRefreshLabel(dataUpdatedAt: number) {
  const [label, setLabel] = useState({ ago: '—', next: '—' })
  useEffect(() => {
    const update = () => {
      if (!dataUpdatedAt) {
        setLabel({ ago: '—', next: '—' })
        return
      }
      const now = Date.now()
      const elapsedSec = Math.floor((now - dataUpdatedAt) / 1000)
      const nextSec = Math.max(0, REFRESH_INTERVAL_SEC - (elapsedSec % REFRESH_INTERVAL_SEC))
      setLabel({
        ago: `${elapsedSec}s ago`,
        next: `${nextSec}s`,
      })
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [dataUpdatedAt])
  return label
}

export function FleetMapPage() {
  const [driverId, setDriverId] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<string>('')

  const { data: drivers = [], isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
    refetchInterval: REFRESH_INTERVAL_MS,
  })
  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({}),
    queryFn: () => api.get<Order[]>('/orders'),
  })

  const driversWithLocation = drivers.filter((d) => d.currentLocation)
  const refreshLabel = useRefreshLabel(dataUpdatedAt ?? 0)
  const onShiftCount = drivers.filter((d) => d.status === 'on-shift').length
  const availableCount = drivers.filter((d) => d.status === 'available').length
  const pendingOrderCount = orders.filter((o) => o.status === 'pending').length

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="py-3 px-4 sm:px-6 border-b border-border bg-card flex-shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex-1 min-w-0">
            <h1 className="text-[15px] font-bold text-foreground">Live Fleet Map</h1>
            <p className="text-[11px] text-muted-foreground font-mono mt-1">{vehicles.length} vehicles · auto-refresh 30s</p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            <Select value={driverId || ALL_VALUE} onValueChange={(v) => setDriverId(v === ALL_VALUE ? '' : v)} aria-label="Filter by driver">
              <SelectTrigger className="w-[180px] h-9 rounded-lg border border-border bg-card shadow-sm text-xs text-muted-foreground gap-1.5 hover:border-muted-foreground/40 [&>svg]:size-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 shrink-0" aria-hidden />
                <SelectValue placeholder="All Drivers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All Drivers</SelectItem>
                {drivers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter || ALL_VALUE} onValueChange={(v) => setStatusFilter(v === ALL_VALUE ? '' : v)} aria-label="Filter by status">
              <SelectTrigger className="w-[140px] h-9 rounded-lg border border-border bg-card shadow-sm text-xs text-muted-foreground gap-1.5 hover:border-muted-foreground/40 [&>svg]:size-2.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    statusFilter === 'on-shift' ? 'bg-success' : statusFilter === 'available' ? 'bg-primary' : 'bg-muted-foreground/60'
                  }`}
                  aria-hidden
                />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="on-shift">On Shift</SelectItem>
                <SelectItem value="offline">Offline</SelectItem>
              </SelectContent>
            </Select>
            <Select value={vehicleTypeFilter || ALL_VALUE} onValueChange={(v) => setVehicleTypeFilter(v === ALL_VALUE ? '' : v)} aria-label="Filter by vehicle type">
              <SelectTrigger className="w-[140px] h-9 rounded-lg border border-border bg-card shadow-sm text-xs text-muted-foreground gap-1.5 hover:border-muted-foreground/40 [&>svg]:size-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 shrink-0" aria-hidden />
                <SelectValue placeholder="Vehicle Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All Types</SelectItem>
                <SelectItem value="Tanker">Tanker</SelectItem>
                <SelectItem value="Truck">Truck</SelectItem>
                <SelectItem value="Van">Van</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label={isFetching ? 'Refreshing map' : 'Refresh map data'}
              className="z-[999] h-9 rounded-lg border-2 border-border shadow-sm font-semibold text-xs hover:border-primary hover:text-primary px-3"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
              <span className="ml-1 text-[10px] font-mono text-muted-foreground">{refreshLabel.next}</span>
            </Button>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 relative m-3 rounded-[14px] border border-border overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
        <div
          className="absolute inset-0 z-[1] pointer-events-none rounded-[14px] opacity-[0.12]"
          style={{
            background: 'linear-gradient(160deg, #dbeafe 0%, #e0f2fe 30%, #f0fdf4 60%, #ecfdf5 100%)',
          }}
          aria-hidden
        />
        <div className="absolute inset-0 z-[2]">
          <Suspense fallback={<div className="h-full flex items-center justify-center bg-muted/20">Loading map…</div>}>
            <FleetMapInner
            drivers={driversWithLocation}
            driverIdFilter={driverId}
            statusFilter={statusFilter}
            vehicleTypeFilter={vehicleTypeFilter}
          />
          </Suspense>
        </div>
        <div className="absolute top-3.5 left-3.5 z-[1000] flex flex-col gap-2 pointer-events-none">
          <div className="bg-card/92 backdrop-blur-md border border-border rounded-[11px] px-3.5 py-2.5 min-w-[135px] shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <div className="text-[22px] font-bold font-mono leading-none text-success">{onShiftCount}</div>
            <div className="text-[9px] text-muted-foreground uppercase tracking-[1.5px] mt-0.5">On Shift</div>
          </div>
          <div className="bg-card/92 backdrop-blur-md border border-border rounded-[11px] px-3.5 py-2.5 min-w-[135px] shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <div className="text-[22px] font-bold font-mono leading-none text-primary">{availableCount}</div>
            <div className="text-[9px] text-muted-foreground uppercase tracking-[1.5px] mt-0.5">Available</div>
          </div>
          <div className="bg-card/92 backdrop-blur-md border border-border rounded-[11px] px-3.5 py-2.5 min-w-[135px] shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <div className="text-[22px] font-bold font-mono leading-none text-warning">{pendingOrderCount}</div>
            <div className="text-[9px] text-muted-foreground uppercase tracking-[1.5px] mt-0.5">Pending Orders</div>
            {pendingOrderCount > 0 && <div className="text-[9px] text-muted-foreground mt-1">needs assignment</div>}
          </div>
        </div>
        <div className="absolute bottom-3.5 right-3.5 z-[1000] flex items-center gap-2 bg-card/95 backdrop-blur-md border border-border rounded-[9px] py-1.5 px-3 text-[10px] text-muted-foreground font-mono shadow-[0_4px_16px_rgba(0,0,0,0.1)] pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          Live · updated {refreshLabel.ago} · next in {refreshLabel.next}
        </div>
      </div>
    </div>
  )
}
