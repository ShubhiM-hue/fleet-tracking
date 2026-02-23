import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useQuery } from '@tanstack/react-query'
import type { Driver, Vehicle, Order } from '@/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

const schema = z.object({
  driverId: z.string().min(1),
  vehicleId: z.string().min(1),
})

type FormValues = z.infer<typeof schema>

interface AssignDriverModalProps {
  order: Order
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AssignDriverModal({ order, open, onOpenChange }: AssignDriverModalProps) {
  const queryClient = useQueryClient()

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })

  const availableDrivers = drivers.filter((d) => d.status === 'available')

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      driverId: order.assignedDriverId ?? '',
      vehicleId: order.assignedVehicleId ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.patch<Order>(`/orders/${order.id}`, {
        assignedDriverId: values.driverId,
        assignedVehicleId: values.vehicleId,
        status: 'assigned',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.orders({}) })
      queryClient.invalidateQueries({ queryKey: QK.drivers })
      toast.success('Driver assigned')
      onOpenChange(false)
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to assign driver. Please try again.'),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Driver</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="driverId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select driver" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableDrivers.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="vehicleId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select vehicle" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {vehicles.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.registration} ({v.type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Assigning...
                </>
              ) : (
                'Assign'
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
