import { useMemo, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { useQuery, useMutation } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useAuthStore } from '@/store/authStore'
import { useDriverStore } from '@/store/driverStore'
import { useUIStore } from '@/store/uiStore'
import type { Hub, Order, Driver } from '@/types'
import { Button } from '@/components/ui/button'
import { Send, Loader2, MapPin, Package } from 'lucide-react'
import { toast } from 'sonner'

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
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#2563eb;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

const redIcon = L.divIcon({
  className: 'dest-marker',
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#dc2626;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function DriverMapPage() {
  const user = useAuthStore((s) => s.user)
  const theme = useUIStore((s) => s.theme)
  const { currentLocation, sendGPSUpdate, setCurrentLocation } = useDriverStore()

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
  useEffect(() => {
    if (!user?.id || currentLocation != null) return
    const me = drivers.find((d) => d.id === user.id)
    if (me?.currentLocation) setCurrentLocation(me.currentLocation)
  }, [user?.id, drivers, currentLocation, setCurrentLocation])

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

  const sendMutationImpl = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Not signed in.')
      const newLoc = sendGPSUpdate()
      if (!newLoc) throw new Error('Location unavailable. Start your shift on My Shift first, then send a GPS update.')
      await api.patch(`/drivers/${user.id}/location`, newLoc)
    },
    onSuccess: () => {
      toast.success('Location updated')
    },
    onError: (err: Error) => {
      toast.error(err.message ?? 'Unable to update location. Please try again.')
    },
  })

  const handleSendGPS = () => {
    sendMutationImpl.mutate()
  }

  const center = currentLocation
    ? [currentLocation.lat, currentLocation.lng] as [number, number]
    : ([39.5, -98] as [number, number])

  const nextStop = destinationHubs[0]
  const incompleteCount = incompleteOrders.length

  const tileUrl =
    theme === 'dark'
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

  return (
    <div className="flex flex-col gap-4 min-h-[calc(100vh-8rem)] flex-1">
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
            <MapPin className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {incompleteCount === 0
                ? 'No pending deliveries today'
                : `${incompleteCount} ${incompleteCount === 1 ? 'delivery' : 'deliveries'} today`}
            </p>
            {nextStop && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                Next: {nextStop.name}
              </p>
            )}
          </div>
        </div>
        <Button
          variant="default"
          size="sm"
          onClick={handleSendGPS}
          disabled={!currentLocation || sendMutationImpl.isPending}
          className="w-full sm:w-auto shrink-0"
        >
          {sendMutationImpl.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Send GPS Update
            </>
          )}
        </Button>
      </div>

      <div className="h-[60vh] min-h-[400px] rounded-xl overflow-hidden border border-border shadow-md">
        <MapContainer
          center={center}
          zoom={currentLocation ? 12 : 4}
          className="h-full w-full z-0"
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
            <Polyline positions={polylinePositions} color="#2563eb" weight={3} />
          )}
        </MapContainer>
      </div>

      {todayOrders.length > 0 && (
        <div className="rounded-xl border border-border bg-card/80 px-4 py-2.5 flex items-center gap-2">
          <Package className="h-4 w-4 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            Blue marker: your location · Red markers: delivery destinations
          </p>
        </div>
      )}
    </div>
  )
}
