import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Allocation, Driver, Vehicle, Order, Hub } from '@/types'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AllocationForm } from './AllocationForm'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Search, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'

function formatDayTitle(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

function toYyyyMmDd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function buildCalendarDays(month: Date): { date: Date; yyyyMmDd: string; isOtherMonth: boolean }[] {
  const y = month.getFullYear()
  const m = month.getMonth()
  const first = new Date(y, m, 1)
  const start = new Date(first)
  const dayOfWeek = first.getDay()
  start.setDate(first.getDate() - dayOfWeek)
  const out: { date: Date; yyyyMmDd: string; isOtherMonth: boolean }[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    out.push({
      date: d,
      yyyyMmDd: toYyyyMmDd(d),
      isOtherMonth: d.getMonth() !== m,
    })
  }
  return out
}

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export function AllocationsPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())
  const [monthInView, setMonthInView] = useState<Date>(() => new Date())
  const [sheetOpen, setSheetOpen] = useState(false)
  const [dayPanelSearch, setDayPanelSearch] = useState('')
  const queryClient = useQueryClient()
  const dateStr = toYyyyMmDd(selectedDate)

  const { data: allocations = [] } = useQuery({
    queryKey: QK.allocations({ date: dateStr }),
    queryFn: () => api.get<Allocation[]>(`/allocations?date=${dateStr}`),
  })

  const { data: allAllocations = [] } = useQuery({
    queryKey: QK.allocations({}),
    queryFn: () => api.get<Allocation[]>('/allocations'),
  })

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })
  const { data: hubs = [] } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })
  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({}),
    queryFn: () => api.get<Order[]>('/orders'),
  })

  const deleteAllocation = useMutation({
    mutationFn: (id: string) => api.delete(`/allocations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.allocations({}) })
      toast.success('Allocation removed')
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to remove allocation. Please try again.'),
  })

  const driverMap = useMemo(() => {
    const m: Record<string, Driver> = {}
    drivers.forEach((d) => { m[d.id] = d })
    return m
  }, [drivers])
  const vehicleMap = useMemo(() => {
    const m: Record<string, Vehicle> = {}
    vehicles.forEach((v) => { m[v.id] = v })
    return m
  }, [vehicles])
  const hubMap = useMemo(() => {
    const m: Record<string, Hub> = {}
    hubs.forEach((h) => { m[h.id] = h })
    return m
  }, [hubs])

  const allocationsThisMonth = useMemo(() => {
    const [y, m] = [monthInView.getFullYear(), monthInView.getMonth()]
    return allAllocations.filter((a) => {
      const [ay, am] = [parseInt(a.date.slice(0, 4), 10), parseInt(a.date.slice(5, 7), 10) - 1]
      return ay === y && am === m
    })
  }, [allAllocations, monthInView])

  const allocationCountByDate = useMemo(() => {
    const count: Record<string, number> = {}
    allAllocations.forEach((a) => { count[a.date] = (count[a.date] ?? 0) + 1 })
    return count
  }, [allAllocations])

  const calendarDays = useMemo(() => buildCalendarDays(monthInView), [monthInView])
  const todayYyyyMmDd = useMemo(() => toYyyyMmDd(new Date()), [])

  const orderForAllocation = (a: Allocation): Order | undefined =>
    orders.find(
      (o) =>
        o.deliveryDate === a.date &&
        o.assignedDriverId === a.driverId &&
        o.assignedVehicleId === a.vehicleId
    )

  const allocatedVehicleIdsForDay = useMemo(
    () => new Set(allocations.map((a) => a.vehicleId)),
    [allocations]
  )
  const availableCount = vehicles.length - allocatedVehicleIdsForDay.size

  const filteredAllocationsForDay = useMemo(() => {
    if (!dayPanelSearch.trim()) return allocations
    const q = dayPanelSearch.trim().toLowerCase()
    return allocations.filter((a) => {
      const driver = driverMap[a.driverId]
      const vehicle = vehicleMap[a.vehicleId]
      const driverMatch = driver && (driver.name.toLowerCase().includes(q) || driver.license.toLowerCase().includes(q))
      const vehicleMatch = vehicle && (vehicle.registration.toLowerCase().includes(q) || vehicle.type.toLowerCase().includes(q))
      return driverMatch || vehicleMatch
    })
  }, [allocations, dayPanelSearch, driverMap, vehicleMap])

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#f0f4f8] dark:bg-slate-900/50">
      <div className="flex items-center justify-between flex-shrink-0 border-b border-[#e2e8f0] dark:border-border bg-[#f0f4f8] dark:bg-slate-900/50 px-5 pt-4 pb-3.5">
        <div>
          <h1 className="text-[20px] font-bold tracking-[-0.3px] text-[#0f172a] dark:text-foreground">Vehicle Allocations</h1>
          <p className="text-[12px] text-[#94a3b8] dark:text-muted-foreground font-mono mt-0.5">
            {formatMonthYear(monthInView)} · {allocationsThisMonth.length} allocation{allocationsThisMonth.length !== 1 ? 's' : ''} this month
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex items-center gap-[7px] rounded-[9px] py-[9px] px-4 text-[13px] font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,.35)] transition-opacity hover:opacity-95 bg-gradient-to-br from-[#2563eb] to-[#1d4ed8]"
        >
          ＋ Allocate Vehicle
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden min-h-0">
        <div className="w-[320px] flex-shrink-0 border-r border-[#e2e8f0] dark:border-border flex flex-col bg-card">
          <div className="flex items-center justify-between px-4 py-4 border-b border-[#e2e8f0] dark:border-border">
            <span className="text-[14px] font-extrabold text-[#0f172a] dark:text-foreground">{formatMonthYear(monthInView)}</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMonthInView((d) => new Date(d.getFullYear(), d.getMonth() - 1))}
                className="h-[30px] w-[30px] rounded-lg border border-[#e2e8f0] dark:border-border bg-[#f1f5f9] dark:bg-muted flex items-center justify-center text-[13px] text-[#475569] dark:text-muted-foreground shadow-[0_1px_3px_rgba(0,0,0,.08)] hover:opacity-90"
                aria-label="Previous month"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setMonthInView((d) => new Date(d.getFullYear(), d.getMonth() + 1))}
                className="h-[30px] w-[30px] rounded-lg border border-[#e2e8f0] dark:border-border bg-[#f1f5f9] dark:bg-muted flex items-center justify-center text-[13px] text-[#475569] dark:text-muted-foreground shadow-[0_1px_3px_rgba(0,0,0,.08)] hover:opacity-90"
                aria-label="Next month"
              >
                ›
              </button>
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="grid grid-cols-7 gap-0.5 mb-1.5">
              {DAY_NAMES.map((name) => (
                <div
                  key={name}
                  className="text-center text-[9px] font-bold text-[#94a3b8] dark:text-muted-foreground uppercase tracking-wider py-1"
                >
                  {name}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map(({ date, yyyyMmDd, isOtherMonth }) => {
                const isToday = yyyyMmDd === todayYyyyMmDd
                const isSelected = dateStr === yyyyMmDd
                const count = allocationCountByDate[yyyyMmDd] ?? 0
                const hasAlloc = count >= 1
                const hasAllocMulti = count >= 2
                return (
                  <button
                    key={yyyyMmDd}
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    className={cn(
                      'aspect-square rounded-[9px] flex items-center justify-center text-[12px] font-semibold relative transition-[color,background-color,border,box-shadow] duration-150 min-h-0',
                      isOtherMonth && 'text-[#94a3b8] dark:text-muted-foreground opacity-40',
                      !isOtherMonth && !isToday && !isSelected && 'text-[#475569] dark:text-muted-foreground hover:bg-[#f1f5f9] dark:hover:bg-muted',
                      isToday && !isSelected && 'bg-[#eff6ff] dark:bg-blue-950/30 text-primary font-extrabold border-[1.5px] border-[#bfdbfe] dark:border-blue-800',
                      isSelected && 'bg-gradient-to-br from-[#2563eb] to-[#0891b2] text-white font-extrabold shadow-[0_2px_12px_rgba(37,99,235,.35)] border-0',
                      hasAlloc && 'after:content-[""] after:absolute after:bottom-[3px] after:left-1/2 after:-translate-x-1/2 after:w-[5px] after:h-[5px] after:rounded-full',
                      hasAlloc && !isSelected && 'after:bg-[#059669]',
                      hasAlloc && isSelected && 'after:bg-white/80',
                      hasAllocMulti && !isSelected && 'after:bg-[#d97706]'
                    )}
                  >
                    {date.getDate()}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex gap-3.5 px-4 py-2.5 border-t border-[#e2e8f0] dark:border-border bg-[#f1f5f9] dark:bg-muted mt-auto">
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#94a3b8] dark:text-muted-foreground">
              <span className="w-[7px] h-[7px] rounded-full bg-[#059669]" />
              1 allocation
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#94a3b8] dark:text-muted-foreground">
              <span className="w-[7px] h-[7px] rounded-full bg-[#d97706]" />
              2+ allocations
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#94a3b8] dark:text-muted-foreground">
              <span className="w-[7px] h-[7px] rounded-full bg-[#2563eb]" />
              Selected
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col bg-[#f8fafc] dark:bg-slate-900/30 min-w-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-[#e2e8f0] dark:border-border bg-card">
            <div>
              <h2 className="text-[15px] font-extrabold text-[#0f172a] dark:text-foreground">{formatDayTitle(selectedDate)}</h2>
              <p className="text-[11px] text-[#94a3b8] dark:text-muted-foreground font-mono mt-0.5">
                {allocations.length} vehicle{allocations.length !== 1 ? 's' : ''} allocated · {availableCount} available
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-[#bfdbfe] dark:border-blue-800 bg-[#eff6ff] dark:bg-blue-950/30 py-[5px] px-2.5 text-[11px] font-bold text-[#2563eb] dark:text-primary">
              📅 {allocations.length} Allocation{allocations.length !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-2.5 min-h-0">
            {allocations.length > 0 && (
              <div className="relative flex-shrink-0">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  placeholder="Search by driver or vehicle..."
                  value={dayPanelSearch}
                  onChange={(e) => setDayPanelSearch(e.target.value)}
                  className="pl-8 h-9 text-xs rounded-lg border-border bg-background"
                  aria-label="Filter allocations by driver or vehicle"
                />
              </div>
            )}
            {filteredAllocationsForDay.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center" role="status" aria-live="polite">
                {allocations.length === 0 ? (
                  <>
                    <p className="text-sm font-medium text-muted-foreground">No allocations for this date</p>
                    <p className="text-xs text-muted-foreground mt-1">Select another date or allocate a vehicle using the button above.</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-muted-foreground">No allocations match your search</p>
                    <p className="text-xs text-muted-foreground mt-1">Try a different driver name or vehicle.</p>
                  </>
                )}
              </div>
            ) : (
              filteredAllocationsForDay.map((a, index) => {
                const driver = driverMap[a.driverId]
                const vehicle = vehicleMap[a.vehicleId]
                const order = orderForAllocation(a)
                const destinationName = order ? hubMap[order.destinationId]?.name : null
                if (!driver || !vehicle) return null
                const initials = driver.name.split(/\s+/).map((n) => n[0]).join('').slice(0, 2).toUpperCase()
                const avatarGradient =
                  index === 1
                    ? 'linear-gradient(135deg,#059669,#047857)'
                    : index === 2
                      ? 'linear-gradient(135deg,#7c3aed,#6d28d9)'
                      : undefined
                return (
                  <div
                    key={a.id}
                    className="bg-card border border-[#e2e8f0] dark:border-border rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,.08)] hover:shadow-[0_4px_16px_rgba(0,0,0,.1)] hover:border-[#cbd5e1] dark:hover:border-slate-600 transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5 p-3.5">
                      <div
                        className="h-[38px] w-[38px] rounded-[10px] flex items-center justify-center text-[13px] font-extrabold text-white flex-shrink-0"
                        style={{
                          background: avatarGradient ?? 'linear-gradient(135deg,#2563eb,#0891b2)',
                        }}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-extrabold text-[#0f172a] dark:text-foreground">{driver.name}</div>
                        <div className="text-[10px] text-[#94a3b8] dark:text-muted-foreground font-mono mt-0.5">
                          {driver.license} · {driver.phone}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="text-[13px] font-extrabold font-mono text-[#0891b2] dark:text-cyan-400 block">
                          {vehicle.registration}
                        </span>
                        <span className="text-[9px] text-[#94a3b8] dark:text-muted-foreground uppercase tracking-wider block mt-0.5">
                          {vehicle.type} · {vehicle.capacity.toLocaleString()}L
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 py-[9px] px-3.5 border-t border-[#e2e8f0] dark:border-border bg-[#f1f5f9] dark:bg-muted text-[11px]">
                      <span className="text-[#94a3b8] dark:text-muted-foreground font-mono">
                        {order && destinationName ? (
                          <>
                            Order: <strong className="text-[#2563eb] dark:text-primary font-bold">#{order.id}</strong> · {destinationName}
                          </>
                        ) : (
                          'Unassigned order'
                        )}
                      </span>
                      <span className="ml-auto text-[10px] text-[#94a3b8] dark:text-muted-foreground font-mono">
                        {vehicle.capacity.toLocaleString()}L cap
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteAllocation.mutate(a.id)}
                        disabled={deleteAllocation.isPending}
                        className="text-[#dc2626] text-[11px] font-semibold py-[3px] px-2 rounded-[5px] border border-[#fecaca] bg-[#fef2f2] dark:bg-red-950/30 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/40 inline-flex items-center gap-1 min-w-[72px] justify-center"
                        aria-label={`Remove allocation for ${driver.name}`}
                      >
                        {deleteAllocation.isPending && deleteAllocation.variables === a.id ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                            Removing...
                          </>
                        ) : (
                          <>✕ Remove</>
                        )}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Allocate Vehicle</SheetTitle>
          </SheetHeader>
          <AllocationForm
            selectedDate={dateStr}
            onSuccess={() => setSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
