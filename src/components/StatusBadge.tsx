import { Badge } from './ui/badge'
import type { OrderStatus } from '../types'

const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Pending', variant: 'secondary' },
  assigned: { label: 'Assigned', variant: 'outline' },
  'in-transit': { label: 'In Transit', variant: 'default' },
  completed: { label: 'Completed', variant: 'outline' },
  failed: { label: 'Failed', variant: 'destructive' },
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, variant } = ORDER_STATUS[status]
  return (
    <Badge
      variant={variant}
      className={status === 'completed' ? 'text-green-500 border-green-500/30 dark:text-green-400' : ''}
    >
      {label}
    </Badge>
  )
}

const DRIVER_STATUS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  available: { label: 'Available', variant: 'outline' },
  'on-shift': { label: 'On Shift', variant: 'default' },
  offline: { label: 'Offline', variant: 'secondary' },
}

export function DriverStatusBadge({ status }: { status: string }) {
  const { label, variant } = DRIVER_STATUS[status] ?? { label: status, variant: 'secondary' as const }
  return <Badge variant={variant}>{label}</Badge>
}
