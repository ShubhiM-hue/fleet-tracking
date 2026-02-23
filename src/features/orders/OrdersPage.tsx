import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Order, Hub } from '@/types'
import { PageHeader } from '@/components/PageHeader'
import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Plus, UserPlus } from 'lucide-react'
import { CreateOrderForm } from './CreateOrderForm'
import { AssignDriverModal } from './AssignDriverModal'
import emptyOrders from '@/assets/empty-orders.svg'

const columnHelper = createColumnHelper<Order>()
const statusTabs = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in-transit', label: 'In Transit' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
]

export function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [assignOrder, setAssignOrder] = useState<Order | null>(null)

  const { data: orders = [], isLoading } = useQuery({
    queryKey: QK.orders({ status: statusFilter }),
    queryFn: async () => {
      const url = statusFilter ? `/orders?status=${statusFilter}` : '/orders'
      return api.get<Order[]>(url)
    },
  })

  const { data: allOrders = [] } = useQuery({
    queryKey: QK.orders({}),
    queryFn: () => api.get<Order[]>('/orders'),
  })
  const pendingCount = allOrders.filter((o) => o.status === 'pending').length
  const inTransitCount = allOrders.filter((o) => o.status === 'in-transit').length
  const completedCount = allOrders.filter((o) => o.status === 'completed').length

  const { data: hubsData = [] } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  const hubMap = useMemo(() => {
    const m: Record<string, string> = {}
    hubsData.forEach((h) => { m[h.id] = h.name })
    return m
  }, [hubsData])

  const columns = [
    columnHelper.accessor('id', {
      header: 'ID',
      cell: (c) => <span className="font-mono text-xs">{c.getValue().slice(0, 12)}…</span>,
    }),
    columnHelper.accessor('destinationId', {
      header: 'Destination',
      cell: (c) => hubMap[c.getValue()] ?? c.getValue(),
    }),
    columnHelper.accessor('product', { header: 'Product', cell: (c) => c.getValue() }),
    columnHelper.accessor('quantity', {
      header: 'Quantity',
      cell: (c) => c.getValue().toLocaleString(),
    }),
    columnHelper.accessor('deliveryDate', { header: 'Delivery Date' }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (c) => <OrderStatusBadge status={c.getValue()} />,
    }),
    columnHelper.accessor('assignedDriverId', {
      header: 'Driver',
      cell: (c) => c.getValue() ?? '—',
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const o = row.original
        if (o.status !== 'pending') return null
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAssignOrder(o)}
          >
            <UserPlus className="h-4 w-4 mr-1" />
            Assign
          </Button>
        )
      },
    }),
  ]

  return (
    <>
      <PageHeader
        title="Orders"
        description="Manage delivery orders"
        action={
          <Button onClick={() => setSheetOpen(true)} className="btn-gradient">
            <Plus className="mr-2 h-4 w-4" />
            Create Order
          </Button>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 py-3">
        <div className="bg-card border border-border rounded-lg p-3 flex items-center gap-2.5 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold font-mono">{allOrders.length}</div>
          <div>
            <div className="text-[11px] text-muted-foreground uppercase tracking-wider">Total</div>
            <div className="text-lg font-bold font-mono">Orders</div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 flex items-center gap-2.5 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-warning font-bold font-mono">{pendingCount}</div>
          <div>
            <div className="text-[11px] text-muted-foreground uppercase tracking-wider">Pending</div>
            <div className="text-lg font-bold font-mono">Orders</div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 flex items-center gap-2.5 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-accent2/10 flex items-center justify-center text-accent2 font-bold font-mono">{inTransitCount}</div>
          <div>
            <div className="text-[11px] text-muted-foreground uppercase tracking-wider">In Transit</div>
            <div className="text-lg font-bold font-mono">Orders</div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 flex items-center gap-2.5 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center text-success font-bold font-mono">{completedCount}</div>
          <div>
            <div className="text-[11px] text-muted-foreground uppercase tracking-wider">Completed</div>
            <div className="text-lg font-bold font-mono">Orders</div>
          </div>
        </div>
      </div>
      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList>
          {statusTabs.map((tab) => (
            <TabsTrigger key={tab.value || 'all'} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="mt-4">
        <DataTable columns={columns as import('@tanstack/react-table').ColumnDef<Order, unknown>[]} data={orders} isLoading={isLoading} emptyState={{ image: emptyOrders, title: 'No orders yet' }} />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Create Order</SheetTitle>
          </SheetHeader>
          <CreateOrderForm onSuccess={() => setSheetOpen(false)} />
        </SheetContent>
      </Sheet>

      {assignOrder && (
        <AssignDriverModal
          order={assignOrder}
          open={!!assignOrder}
          onOpenChange={(open) => !open && setAssignOrder(null)}
        />
      )}
    </>
  )
}
