import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useQuery } from '@tanstack/react-query'
import type { Driver, Vehicle } from '@/types'
import { Button } from '@/components/ui/button'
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
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

const schema = z.object({
  vehicleId: z.string().min(1),
  driverId: z.string().min(1),
  date: z.string().min(1),
})

type FormValues = z.infer<typeof schema>

interface AllocationFormProps {
  selectedDate: string
  onSuccess: () => void
}

export function AllocationForm({ selectedDate, onSuccess }: AllocationFormProps) {
  const queryClient = useQueryClient()

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })
  const { data: vehicles = [] } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      vehicleId: '',
      driverId: '',
      date: selectedDate,
    },
  })

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.post<{ id: string }>('/allocations', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.allocations({}) })
      toast.success('Allocation created')
      onSuccess()
    },
    onError: (err: Error & { status?: number }) => {
      const msg = err.message ?? 'Failed to create allocation'
      toast.error(msg)
      if (err.status === 409) {
        form.setError('root', { type: 'manual', message: msg })
      }
    },
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((v) => {
          form.clearErrors('root')
          mutation.mutate({ ...v, date: selectedDate })
        })}
        className="space-y-4 mt-4"
      >
        {form.formState.errors.root?.message && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/50 bg-destructive/10 text-destructive text-sm px-3 py-2"
          >
            {form.formState.errors.root.message}
          </div>
        )}
        <FormField
          control={form.control}
          name="vehicleId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vehicle</FormLabel>
              <Select onValueChange={(v) => { field.onChange(v); form.clearErrors('root') }} value={field.value}>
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
        <FormField
          control={form.control}
          name="driverId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Driver</FormLabel>
              <Select onValueChange={(v) => { field.onChange(v); form.clearErrors('root') }} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select driver" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {drivers.map((d) => (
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
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} value={selectedDate} readOnly />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              Allocating...
            </>
          ) : (
            'Allocate'
          )}
        </Button>
      </form>
    </Form>
  )
}
