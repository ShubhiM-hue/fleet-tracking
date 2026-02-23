import { useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, ZoomControl } from 'react-leaflet'
import L from 'leaflet'
import type { Driver, Vehicle, Order } from '@/types'
import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@/store/uiStore'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import markerDriver from '@/assets/marker-driver.svg'
import markerTankerActive from '@/assets/marker-tanker-active.svg'
import markerVehicleOffline from '@/assets/marker-vehicle-offline.svg'

if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  })
}

function createDriverIcon(status: string, hasVehicle: boolean): L.DivIcon {
  const url =
    status === 'on-shift' && hasVehicle
      ? markerTankerActive
      : status === 'offline'
        ? markerVehicleOffline
        : markerDriver
  return L.divIcon({
    className: 'custom-marker',
    html: `<img src="${url}" width="32" height="32" alt="" style="display:block" />`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  })
}

interface FleetMapInnerProps {
  drivers: Driver[]
  driverIdFilter: string
  statusFilter: string
  vehicleTypeFilter: string
}

export function FleetMapInner({
  drivers,
  driverIdFilter,
  statusFilter,
  vehicleTypeFilter,
}: FleetMapInnerProps) {
  const theme = useUIStore((s) => s.theme)
  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({}),
    queryFn: () => api.get<Order[]>('/orders'),
  })

  const filtered = useMemo(() => {
    let list = drivers
    if (driverIdFilter) list = list.filter((d) => d.id === driverIdFilter)
    if (statusFilter) list = list.filter((d) => d.status === statusFilter)
    if (vehicleTypeFilter) {
      const orderVehicleIds = new Set(
        orders.filter((o) => o.assignedVehicleId).map((o) => o.assignedVehicleId!)
      )
      const vehicleIdsOfType = new Set(
        vehicles.filter((v) => v.type === vehicleTypeFilter).map((v) => v.id)
      )
      list = list.filter((d) => {
        const order = orders.find((o) => o.assignedDriverId === d.id)
        const vid = order?.assignedVehicleId
        return !vid || (vehicleIdsOfType.has(vid) && orderVehicleIds.has(vid))
      })
    }
    return list
  }, [drivers, driverIdFilter, statusFilter, vehicleTypeFilter, orders, vehicles])

  const vehicleMap = useMemo(() => {
    const m: Record<string, Vehicle> = {}
    vehicles.forEach((v) => { m[v.id] = v })
    return m
  }, [vehicles])

  const tileUrl =
    theme === 'dark'
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

  return (
    <MapContainer
      center={[39.5, -98]}
      zoom={4}
      className="h-full w-full z-0"
      zoomControl={false}
    >
      <ZoomControl position="topright" />
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        url={tileUrl}
      />
      {filtered.length === 0 ? (
        <div
          className="absolute inset-0 z-[1000] flex items-center justify-center bg-background/80 dark:bg-background/90"
          role="status"
          aria-live="polite"
        >
          <div className="text-center px-4 py-6 rounded-xl border border-border bg-card shadow-lg max-w-sm">
            <p className="font-medium text-foreground">No drivers on map</p>
            <p className="text-sm text-muted-foreground mt-1">
              No vehicles match the current filters, or no drivers have reported location yet. Try changing filters or wait for GPS updates.
            </p>
          </div>
        </div>
      ) : null}
      {filtered.map((driver) => {
        const loc = driver.currentLocation!
        const order = orders.find((o) => o.assignedDriverId === driver.id)
        const vehicle = order?.assignedVehicleId
          ? vehicleMap[order.assignedVehicleId]
          : null
        return (
          <Marker
            key={driver.id}
            position={[loc.lat, loc.lng]}
            icon={createDriverIcon(driver.status, !!vehicle)}
          >
            <Popup minWidth={220}>
              <div className="w-full p-0">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-[34px] h-[34px] rounded-[9px] bg-gradient-to-br from-success to-success/90 flex items-center justify-center text-sm font-bold text-white shrink-0">
                    {driver.name.split(/\s+/).map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-foreground truncate">{driver.name}</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">
                      {vehicle
                        ? `${vehicle.registration} · ${vehicle.type}${vehicle.capacity ? ` · ${vehicle.capacity}L` : ''}`
                        : 'No vehicle'}
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center py-1.5 border-t border-border">
                  <span className="text-[10px] text-muted-foreground">Status</span>
                  <span
                    className={
                      driver.status === 'on-shift'
                        ? 'inline-flex items-center gap-1 py-0.5 px-2 rounded-[10px] text-[9px] font-bold uppercase tracking-wide bg-success/10 text-success border border-success/20'
                        : driver.status === 'available'
                          ? 'inline-flex items-center gap-1 py-0.5 px-2 rounded-[10px] text-[9px] font-bold uppercase tracking-wide bg-primary/10 text-primary border border-primary/20'
                          : 'inline-flex items-center gap-1 py-0.5 px-2 rounded-[10px] text-[9px] font-bold uppercase tracking-wide bg-muted text-muted-foreground border border-border'
                    }
                  >
                    ● {driver.status.replace('-', ' ')}
                  </span>
                </div>
                {order && (
                  <>
                    <div className="flex justify-between items-center py-1.5 border-t border-border">
                      <span className="text-[10px] text-muted-foreground">Current Order</span>
                      <span className="text-[10px] font-bold font-mono text-accent2">{order.id.slice(0, 12)}…</span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-t border-border">
                      <span className="text-[10px] text-muted-foreground">Delivery</span>
                      <span className="text-[10px] font-bold font-mono text-foreground">
                        {order.quantity}L {order.product}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between items-center py-1.5 border-t border-border">
                  <span className="text-[10px] text-muted-foreground">Last ping</span>
                  <span className="text-[10px] font-bold font-mono text-foreground">just now</span>
                </div>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </MapContainer>
  )
}
