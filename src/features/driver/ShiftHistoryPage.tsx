import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useAuthStore } from '@/store/authStore'
import type { Allocation, Vehicle, Order } from '@/types'
import { Truck, Calendar, CheckCircle, XCircle } from 'lucide-react'
import emptyHistory from '@/assets/empty-history.svg'

function formatDisplayDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7)
}

export function ShiftHistoryPage() {
  const user = useAuthStore((s) => s.user)

  const { data: allocations = [] } = useQuery({
    queryKey: QK.allocations({ driverId: user?.id ?? '' }),
    queryFn: () => api.get<Allocation[]>(`/allocations?driverId=${user?.id}`),
    enabled: !!user?.id,
  })

  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({ driverId: user?.id ?? '' }),
    queryFn: () => api.get<Order[]>(`/orders?driverId=${user?.id}`),
    enabled: !!user?.id,
  })

  const vehicleMap: Record<string, string> = {}
  vehicles.forEach((v) => { vehicleMap[v.id] = `${v.registration} (${v.type})` })

  const allocationsByDate = [...allocations].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  const thisMonth = new Date().toISOString().slice(0, 7)
  const shiftsThisMonth = allocationsByDate.filter((a) => getMonthKey(a.date) === thisMonth).length

  const totalDeliveries = allocationsByDate.reduce((sum, alloc) => {
    const n = orders.filter(
      (o) => o.assignedDriverId === user?.id && o.deliveryDate === alloc.date
    ).length
    return sum + n
  }, 0)
  const totalCompleted = allocationsByDate.reduce((sum, alloc) => {
    const dateOrders = orders.filter(
      (o) => o.assignedDriverId === user?.id && o.deliveryDate === alloc.date
    )
    return sum + dateOrders.filter((o) => o.status === 'completed').length
  }, 0)

  return (
    <div className="space-y-5 flex flex-col min-h-0">
      <div>
        <h2 className="text-xl font-bold text-foreground">Shift History</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Past shifts and delivery summaries</p>
      </div>

      {allocationsByDate.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 rounded-2xl border border-border bg-card shadow-sm" role="status" aria-live="polite">
          <div className="w-20 h-20 rounded-2xl bg-muted border border-border flex items-center justify-center mb-5">
            <Truck className="h-10 w-10 text-muted-foreground" />
          </div>
          <img src={emptyHistory} alt="" className="h-28 w-auto object-contain mb-4 opacity-80" aria-hidden />
          <p className="font-semibold text-foreground">No past shifts</p>
          <p className="text-sm text-muted-foreground mt-2 text-center max-w-[240px]">Start a shift to see your history and delivery stats here.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
            {shiftsThisMonth > 0 && (
              <div className="rounded-xl border border-border bg-card/80 px-4 py-3 flex items-center gap-3 shadow-sm">
                <Calendar className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{shiftsThisMonth} shift{shiftsThisMonth !== 1 ? 's' : ''} this month</p>
                  <p className="text-xs text-muted-foreground">Below are all your past allocations</p>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-border bg-muted/50 px-4 py-3 flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-500" />
              <p className="text-sm text-foreground">
                <span className="font-semibold">{allocationsByDate.length}</span> shift{allocationsByDate.length !== 1 ? 's' : ''} total
                {totalDeliveries > 0 && (
                  <> · <span className="font-semibold">{totalCompleted}</span> / {totalDeliveries} deliveries completed</>
                )}
              </p>
            </div>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 overflow-y-auto min-h-0 flex-1 -mr-1 pr-1"
            role="list"
            aria-label="Shift history list"
          >
            {allocationsByDate.map((alloc) => {
              const dateOrders = orders.filter(
                (o) =>
                  o.assignedDriverId === user?.id &&
                  o.deliveryDate === alloc.date
              )
              const completed = dateOrders.filter((o) => o.status === 'completed').length
              const failed = dateOrders.filter((o) => o.status === 'failed').length
              const total = dateOrders.length
              return (
                <div
                  key={alloc.id}
                  role="listitem"
                  className="rounded-xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="p-4 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <Truck className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{formatDisplayDate(alloc.date)}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {vehicleMap[alloc.vehicleId] ?? alloc.vehicleId}
                      </p>
                      <div className="flex items-center gap-3 mt-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-500">
                          <CheckCircle className="h-3.5 w-3.5" />
                          {completed} completed
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <XCircle className="h-3.5 w-3.5" />
                          {failed} failed
                        </span>
                        {total > 0 && (
                          <span className="text-xs text-muted-foreground font-mono">
                            {total} total delivery{total !== 1 ? 'ies' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
