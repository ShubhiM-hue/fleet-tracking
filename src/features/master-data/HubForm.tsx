import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Hub } from '@/types'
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
  name: z.string().min(2),
  type: z.enum(['hub', 'terminal']),
  address: z.string().min(5),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
})

type FormValues = z.infer<typeof schema>

interface HubFormProps {
  hub: Hub | null
  onSuccess: () => void
}

export function HubForm({ hub, onSuccess }: HubFormProps) {
  const queryClient = useQueryClient()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as import('react-hook-form').Resolver<FormValues>,
    defaultValues: hub
      ? {
          name: hub.name,
          type: hub.type,
          address: hub.address,
          lat: hub.coordinates.lat,
          lng: hub.coordinates.lng,
        }
      : {
          name: '',
          type: 'hub',
          address: '',
          lat: 40.7128,
          lng: -74.006,
        },
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.post<Hub>('/hubs', {
        name: data.name,
        type: data.type,
        address: data.address,
        coordinates: { lat: data.lat, lng: data.lng },
        inventory: {},
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.hubs })
      toast.success('Hub created')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to save hub. Please try again.'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.patch<Hub>(`/hubs/${hub!.id}`, {
        name: data.name,
        type: data.type,
        address: data.address,
        coordinates: { lat: data.lat, lng: data.lng },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.hubs })
      toast.success('Hub updated')
      onSuccess()
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to update hub. Please try again.'),
  })

  const onSubmit = (values: FormValues) => {
    if (hub) updateMutation.mutate(values)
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
                  <SelectItem value="hub">Hub</SelectItem>
                  <SelectItem value="terminal">Terminal</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="lat"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Latitude</FormLabel>
                <FormControl>
                  <Input type="number" step="any" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lng"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Longitude</FormLabel>
                <FormControl>
                  <Input type="number" step="any" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              {hub ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            hub ? 'Update' : 'Create'
          )}
        </Button>
      </form>
    </Form>
  )
}
