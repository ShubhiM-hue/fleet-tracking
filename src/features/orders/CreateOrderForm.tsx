import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { useQuery } from '@tanstack/react-query'
import type { Hub, Order } from '@/types'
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
import productDiesel from '@/assets/product-diesel.svg'
import productPetrol from '@/assets/product-petrol.svg'
import productCng from '@/assets/product-cng.svg'

const schema = z.object({
  destinationId: z.string().min(1, 'Select a destination'),
  product: z.enum(['diesel', 'petrol', 'cng']),
  quantity: z.coerce.number().min(1).max(50000),
  deliveryDate: z.string().min(1),
})

type FormValues = z.infer<typeof schema>

interface CreateOrderFormProps {
  onSuccess: () => void
}

export function CreateOrderForm({ onSuccess }: CreateOrderFormProps) {
  const queryClient = useQueryClient()

  const { data: hubs = [] } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as import('react-hook-form').Resolver<FormValues>,
    defaultValues: {
      destinationId: '',
      product: 'diesel',
      quantity: 5000,
      deliveryDate: new Date().toISOString().slice(0, 10),
    },
  })

  const mutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.post<Order>('/orders', {
        destinationId: data.destinationId,
        product: data.product,
        quantity: data.quantity,
        deliveryDate: data.deliveryDate,
      }),
    onMutate: async (newOrder) => {
      await queryClient.cancelQueries({ queryKey: QK.orders({}) })
      const prev = queryClient.getQueryData<Order[]>(QK.orders({}))
      const optimistic: Order = {
        id: 'temp-' + Date.now(),
        destinationId: newOrder.destinationId,
        product: newOrder.product,
        quantity: newOrder.quantity,
        deliveryDate: newOrder.deliveryDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
      }
      queryClient.setQueryData<Order[]>(QK.orders({}), (old) => [...(old ?? []), optimistic])
      return { prev }
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) queryClient.setQueryData(QK.orders({}), context.prev)
      toast.error('Failed to create order')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.orders({}) })
      toast.success('Order created')
      onSuccess()
    },
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4 mt-4">
        <FormField
          control={form.control}
          name="destinationId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Destination</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select hub/terminal" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {hubs.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.name}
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
          name="product"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="diesel">
                    <span className="flex items-center gap-2">
                      <img src={productDiesel} alt="" className="h-4 w-4" aria-hidden />
                      Diesel
                    </span>
                  </SelectItem>
                  <SelectItem value="petrol">
                    <span className="flex items-center gap-2">
                      <img src={productPetrol} alt="" className="h-4 w-4" aria-hidden />
                      Petrol
                    </span>
                  </SelectItem>
                  <SelectItem value="cng">
                    <span className="flex items-center gap-2">
                      <img src={productCng} alt="" className="h-4 w-4" aria-hidden />
                      CNG
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Quantity (L)</FormLabel>
              <FormControl>
                <Input type="number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="deliveryDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              Creating...
            </>
          ) : (
            'Create Order'
          )}
        </Button>
      </form>
    </Form>
  )
}
