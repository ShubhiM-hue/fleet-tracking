import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Vehicle } from '@/types'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

const schema = z.object({
  registration: z.string().min(3),
  type: z.enum(['Tanker', 'Truck', 'Van']),
  capacity: z.coerce.number().min(100),
})

type FormValues = z.infer<typeof schema>

interface VehicleFormProps {
  vehicle: Vehicle | null
  onSuccess: () => void
}

export function VehicleForm({ vehicle, onSuccess }: VehicleFormProps) {
  const queryClient = useQueryClient()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as import('react-hook-form').Resolver<FormValues>,
    defaultValues: vehicle
      ? {
          registration: vehicle.registration,
          type: vehicle.type,
          capacity: vehicle.capacity,
        }
      : { registration: '', type: 'Truck', capacity: 5000 },
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => api.post<Vehicle>('/vehicles', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.vehicles })
      toast.success('Vehicle created')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to save vehicle. Please try again.'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.patch<Vehicle>(`/vehicles/${vehicle!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.vehicles })
      toast.success('Vehicle updated')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to update vehicle. Please try again.'),
  })

  const onSubmit = (values: FormValues) => {
    if (vehicle) updateMutation.mutate(values)
    else createMutation.mutate(values)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <FormField
          control={form.control}
          name="registration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Registration</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Tanker">Tanker</SelectItem>
                  <SelectItem value="Truck">Truck</SelectItem>
                  <SelectItem value="Van">Van</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="capacity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Capacity (L)</FormLabel>
              <FormControl>
                <Input type="number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              {vehicle ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            vehicle ? 'Update' : 'Create'
          )}
        </Button>
      </form>
    </Form>
  )
}
