import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Driver } from '@/types'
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
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

const schema = z.object({
  name: z.string().min(2),
  license: z.string().min(5),
  phone: z.string().min(10),
})

type FormValues = z.infer<typeof schema>

interface DriverFormProps {
  driver: Driver | null
  onSuccess: () => void
}

export function DriverForm({ driver, onSuccess }: DriverFormProps) {
  const queryClient = useQueryClient()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: driver
      ? { name: driver.name, license: driver.license, phone: driver.phone }
      : { name: '', license: '', phone: '' },
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => api.post<Driver>('/drivers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.drivers })
      toast.success('Driver created')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to save driver. Please try again.'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.patch<Driver>(`/drivers/${driver!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.drivers })
      toast.success('Driver updated')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to update driver. Please try again.'),
  })

  const onSubmit = (values: FormValues) => {
    if (driver) updateMutation.mutate(values)
    else createMutation.mutate(values)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="license"
          render={({ field }) => (
            <FormItem>
              <FormLabel>License</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              {driver ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            driver ? 'Update' : 'Create'
          )}
        </Button>
      </form>
    </Form>
  )
}
