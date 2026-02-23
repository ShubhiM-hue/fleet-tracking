import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useAuthStore } from '@/store/authStore'
import { useDriverStore } from '@/store/driverStore'
import type { Allocation, Driver, Vehicle, Order, Hub } from '@/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Loader2, Truck, MapPin, Package, Fuel } from 'lucide-react'
import { DriverMapCompact } from './DriverMapCompact'

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime(ms: number): string {
  const d = new Date(ms)
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

const PRODUCT_STYLES: Record<string, string> = {
  diesel: 'text-primary',
  petrol: 'text-emerald-600 dark:text-emerald-500',
  cng: 'text-violet-600 dark:text-violet-500',
}

const PRODUCT_ICON: Record<string, typeof Fuel> = {
  diesel: Fuel,
  petrol: Fuel,
  cng: Fuel,
}

export function ShiftPage() {
  const user = useAuthStore((s) => s.user)
  const { shiftStatus, startShift, endShift, currentLocation, shiftStartedAt, sendGPSUpdate, lastGpsAt } = useDriverStore()
  const queryClient = useQueryClient()
  const [failOrder, setFailOrder] = useState<Order | null>(null)
  const [failReason, setFailReason] = useState('')
  const [showEndShiftConfirm, setShowEndShiftConfirm] = useState(false)
  const [, setTick] = useState(0)

  const { data: allocations = [] } = useQuery({
    queryKey: QK.allocations({ driverId: user?.id ?? '', date: todayStr() }),
    queryFn: () => api.get<Allocation[]>(`/allocations?driverId=${user?.id}&date=${todayStr()}`),
    enabled: !!user?.id,
  })

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
  const driver = drivers.find((d) => d.id === user?.id)

  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({ driverId: user?.id ?? '' }),
    queryFn: () => api.get<Order[]>(`/orders?driverId=${user?.id}`),
    enabled: !!user?.id,
  })

  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
  const { data: hubs = [] } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  const todayAllocation = allocations.find((a) => a.date === todayStr())
  const todayOrders = orders.filter((o) => o.deliveryDate === todayStr()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const vehicle = todayAllocation ? vehicles.find((v) => v.id === todayAllocation.vehicleId) : null
  const hubMap: Record<string, Hub> = {}
  hubs.forEach((h) => { hubMap[h.id] = h })

  const updateDriverMutation = useMutation({
    mutationFn: (status: 'on-shift' | 'available') => api.patch<Driver>(`/drivers/${user!.id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QK.drivers }),
    onError: (err: Error) => toast.error(err.message ?? 'Something went wrong. Please try again.'),
  })

  const updateOrderMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
      failureReason,
    }: { orderId: string; status: 'completed' | 'failed'; failureReason?: string }) =>
      api.patch<Order>(`/orders/${orderId}`, { status, ...(failureReason && { failureReason }) }),
    onSuccess: (_, v) => {
      queryClient.invalidateQueries({ queryKey: QK.orders({}) })
      if (v.status === 'completed') toast.success('Delivery completed')
      setFailOrder(null)
      setFailReason('')
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to update delivery. Please try again.'),
  })

  useEffect(() => {
    if (shiftStatus !== 'active') return
    const id = setInterval(() => setTick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [shiftStatus])

  const handleStartShift = () => {
    const loc = driver?.currentLocation ?? { lat: 40.71, lng: -74.01 }
    startShift(loc)
    updateDriverMutation.mutate('on-shift')
    toast.success('Shift started')
  }

  const handleEndShift = () => {
    endShift()
    updateDriverMutation.mutate('available')
    setShowEndShiftConfirm(false)
    toast.success('Shift ended')
  }

  const handleSendGps = () => {
    if (sendGPSUpdate()) toast.success('Location updated')
  }

  const doneCount = todayOrders.filter((o) => o.status === 'completed').length
  const totalLoad = todayOrders.reduce((sum, o) => sum + o.quantity, 0)
  const gpsSecondsAgo = lastGpsAt ? Math.max(0, Math.floor((Date.now() - lastGpsAt) / 1000)) : null

  const isActive = shiftStatus === 'active'
  const shiftStartTime = shiftStartedAt ? formatTime(shiftStartedAt) : '--'

  if (!user?.id) return null

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-border bg-card/80 px-4 py-3 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {formatDate(new Date())}
            {todayAllocation && (
              <span className="ml-2 font-medium text-foreground">
                · {todayOrders.length} {todayOrders.length === 1 ? 'delivery' : 'deliveries'} today
              </span>
            )}
          </p>
        </div>

        {!todayAllocation ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-md">
            <div className="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
              <Truck className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-medium text-foreground">No shift scheduled for today</p>
            <p className="text-sm text-muted-foreground mt-2">Check back or contact your manager for allocations.</p>
          </div>
        ) : (
          <>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-lg dark:bg-gradient-to-br dark:from-primary/10 dark:to-cyan-500/10 dark:border-primary/20">
              <div className="absolute top-[-40px] right-[-40px] w-[130px] h-[130px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,.08),transparent_70%)] dark:bg-[radial-gradient(circle,rgba(37,99,235,.15),transparent_70%)]" />
              <div className="relative flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Truck className="h-7 w-7 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-extrabold text-foreground tracking-tight">
                    {vehicle?.registration ?? '—'} · {vehicle?.type ?? '—'}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono mt-1">
                    Cap: {vehicle?.capacity.toLocaleString()}L · Reg: {vehicle?.registration ?? '—'}
                  </div>
                </div>
                {isActive && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 py-2 px-3">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-500" />
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">On Shift</span>
                  </div>
                )}
              </div>
              {!isActive ? (
                <div className="relative">
                  <p className="text-xs text-muted-foreground mb-3">Ready when you are. Tap below to start your shift and see today&apos;s deliveries.</p>
                  <button
                    type="button"
                    onClick={handleStartShift}
                    disabled={updateDriverMutation.isPending}
                    className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-lg hover:opacity-95 transition-opacity"
                  >
                    Start Shift
                  </button>
                </div>
              ) : (
                <div className="relative grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">Today&apos;s Date</div>
                    <div className="text-sm font-bold font-mono text-foreground">{formatDate(new Date())}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">Shift Started</div>
                    <div className="text-sm font-bold font-mono text-foreground">{shiftStartTime}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">Deliveries</div>
                    <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-500">{doneCount} / {todayOrders.length} done</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">Total Load</div>
                    <div className="text-sm font-bold font-mono text-foreground">{totalLoad.toLocaleString()} L</div>
                  </div>
                </div>
              )}
            </div>

            {isActive && (
              <>
                <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4 shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-foreground">GPS Location</div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      {currentLocation
                        ? `${currentLocation.lat.toFixed(4)}° N, ${Math.abs(currentLocation.lng).toFixed(4)}° W${gpsSecondsAgo != null ? ` · Updated ${gpsSecondsAgo}s ago` : ''}`
                        : 'No location'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendGps}
                    className="rounded-lg bg-primary text-primary-foreground text-xs font-bold py-2.5 px-4 whitespace-nowrap shadow-md hover:opacity-95"
                  >
                    Send Update
                  </button>
                </div>

                <DriverMapCompact />

                <div className="flex items-center gap-2 pt-1">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Deliveries Today</span>
                  <span className="flex-1 h-px bg-border" />
                </div>

                {todayOrders.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-muted/30 py-10 text-center">
                    <Package className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-60" />
                    <p className="text-sm font-medium text-foreground">No deliveries for today</p>
                    <p className="text-xs text-muted-foreground mt-1">Your run is clear.</p>
                  </div>
                ) : (
                  todayOrders.map((order, idx) => {
                    const hub = hubMap[order.destinationId]
                    const isDone = order.status === 'completed' || order.status === 'failed'
                    const isTransit = order.status === 'in-transit' || order.status === 'assigned'
                    const ProductIcon = PRODUCT_ICON[order.product] ?? Fuel
                    return (
                      <div
                        key={order.id}
                        className={cn(
                          'rounded-xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md transition-all',
                          isDone && 'opacity-70'
                        )}
                      >
                        <div className={cn('flex items-start gap-3 pt-4 pr-4 pb-3 pl-4', isDone && 'bg-emerald-50/50 dark:bg-emerald-950/20')}>
                          <div className="w-8 h-8 rounded-lg bg-muted border border-border flex items-center justify-center text-xs font-bold font-mono text-muted-foreground flex-shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-base font-extrabold text-foreground">
                              {hub?.name ?? order.destinationId}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {hub?.address ?? '—'}
                            </div>
                          </div>
                          <div>
                            {order.status === 'completed' && (
                              <span className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400">
                                ✓ Delivered
                              </span>
                            )}
                            {order.status === 'failed' && (
                              <span className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-destructive/30 bg-destructive/10 text-destructive">
                                ✕ Failed
                              </span>
                            )}
                            {isTransit && (
                              <span className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-cyan-200 bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:border-cyan-800 dark:text-cyan-400">
                                In Transit
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 py-3 px-4 border-t border-border bg-muted/40">
                          <span className={cn('flex items-center gap-1.5 text-xs font-bold', PRODUCT_STYLES[order.product] ?? '')}>
                            <ProductIcon className="h-3.5 w-3.5" />
                            {order.product.charAt(0).toUpperCase() + order.product.slice(1)}
                          </span>
                          <span className="text-sm font-extrabold font-mono text-foreground ml-auto">
                            {order.quantity.toLocaleString()} L
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            Due: {order.deliveryDate ? new Date(order.deliveryDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                          </span>
                        </div>
                        {!isDone && (
                          <div className="flex gap-2 p-3 border-t border-border">
                            <button
                              type="button"
                              onClick={() => updateOrderMutation.mutate({ orderId: order.id, status: 'completed' })}
                              disabled={updateOrderMutation.isPending}
                              className="flex-1 py-2.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-600 dark:border-emerald-700 dark:text-white hover:bg-emerald-100 dark:hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5"
                            >
                              {updateOrderMutation.isPending && updateOrderMutation.variables?.orderId === order.id ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                  Updating...
                                </>
                              ) : (
                                <>✓ Mark Complete</>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setFailOrder(order)}
                              className="flex-1 py-2.5 rounded-lg text-xs font-bold border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20"
                            >
                              ✕ Mark Failed
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}

                <button
                  type="button"
                  onClick={() => setShowEndShiftConfirm(true)}
                  className="w-full py-3.5 rounded-xl border-2 border-destructive/30 bg-destructive/10 text-destructive font-bold text-sm tracking-wide hover:bg-destructive/20 transition-colors"
                >
                  ⏹ End Shift
                </button>
              </>
            )}
          </>
        )}
      </div>

      <AlertDialog open={showEndShiftConfirm} onOpenChange={setShowEndShiftConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End shift?</AlertDialogTitle>
            <AlertDialogDescription>You will be marked as available. Confirm to end your shift.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleEndShift}>End Shift</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!failOrder} onOpenChange={() => setFailOrder(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark delivery as failed</AlertDialogTitle>
            <AlertDialogDescription>Provide a reason for the failure.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            placeholder="Reason..."
            value={failReason}
            onChange={(e) => setFailReason(e.target.value)}
            className="min-h-[80px]"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                failOrder && updateOrderMutation.mutate({ orderId: failOrder.id, status: 'failed', failureReason: failReason })
              }
              disabled={updateOrderMutation.isPending}
            >
              {updateOrderMutation.isPending && updateOrderMutation.variables?.orderId === failOrder?.id ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Submitting...
                </>
              ) : (
                'Submit'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
