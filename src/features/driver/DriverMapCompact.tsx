import { useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useAuthStore } from '@/store/authStore'
import { useDriverStore } from '@/store/driverStore'
import { useUIStore } from '@/store/uiStore'
import type { Hub, Order } from '@/types'
import { Link } from 'react-router-dom'
import { MapPin, ExternalLink } from 'lucide-react'

if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  })
}

const blueIcon = L.divIcon({
  className: 'driver-marker',
  html: '<div style="width:24px;height:24px;border-radius:50%;background:#2563eb;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

const redIcon = L.divIcon({
  className: 'dest-marker',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#dc2626;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function DriverMapCompact() {
  const user = useAuthStore((s) => s.user)
  const theme = useUIStore((s) => s.theme)
  const { currentLocation } = useDriverStore()

  const tileUrl =
    theme === 'dark'
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({ driverId: user?.id ?? '' }),
    queryFn: () => api.get<Order[]>(`/orders?driverId=${user?.id}`),
    enabled: !!user?.id,
  })
  const { data: hubs = [] } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  const todayOrders = orders.filter((o) => o.deliveryDate === todayStr())
  const incompleteOrders = todayOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'failed'
  )
  const destinationHubs = useMemo(() => {
    const ids = [...new Set(incompleteOrders.map((o) => o.destinationId))]
    return ids.map((id) => hubs.find((h) => h.id === id)).filter(Boolean) as Hub[]
  }, [incompleteOrders, hubs])

  const polylinePositions = useMemo(() => {
    const loc = currentLocation
    if (!loc || destinationHubs.length === 0) return []
    const sorted = [...destinationHubs].sort((a, b) => {
      const distA =
        (a.coordinates.lat - loc.lat) ** 2 + (a.coordinates.lng - loc.lng) ** 2
      const distB =
        (b.coordinates.lat - loc.lat) ** 2 + (b.coordinates.lng - loc.lng) ** 2
      return distA - distB
    })
    const nearest = sorted[0]
    return [
      [loc.lat, loc.lng] as [number, number],
      [nearest.coordinates.lat, nearest.coordinates.lng] as [number, number],
    ]
  }, [currentLocation, destinationHubs])

  const center = currentLocation
    ? [currentLocation.lat, currentLocation.lng] as [number, number]
    : ([39.5, -98] as [number, number])

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
      <div className="h-[200px] w-full relative z-0">
        <MapContainer
          center={center}
          zoom={currentLocation ? 12 : 4}
          className="h-full w-full"
          style={{ minHeight: 200 }}
        >
          <TileLayer
            attribution='&copy; CARTO'
            url={tileUrl}
          />
          {currentLocation && (
            <Marker position={[currentLocation.lat, currentLocation.lng]} icon={blueIcon} />
          )}
          {destinationHubs.map((h) => (
            <Marker
              key={h.id}
              position={[h.coordinates.lat, h.coordinates.lng]}
              icon={redIcon}
            />
          ))}
          {polylinePositions.length === 2 && (
            <Polyline positions={polylinePositions} color="#2563eb" weight={2} />
          )}
        </MapContainer>
      </div>
      <Link
        to="/driver/map"
        className="flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
      >
        <MapPin className="h-4 w-4" />
        View full map
        <ExternalLink className="h-3.5 w-3.5" />
      </Link>
    </div>
  )
}
