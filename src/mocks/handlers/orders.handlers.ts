import { http, HttpResponse, delay } from 'msw'
import { db, dbHelpers } from '../db'

export const orderHandlers = [
  http.get('/api/orders', async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const status = url.searchParams.get('status')
    const driverId = url.searchParams.get('driverId')
    const today = new Date().toISOString().slice(0, 10)
    let orders = db.orders
    if (status) orders = orders.filter(o => o.status === status)
    if (driverId) orders = orders.filter(o => o.assignedDriverId === driverId)
    orders = orders.map(o => (o.deliveryDate === '2025-11-24' ? { ...o, deliveryDate: today } : o))
    return HttpResponse.json(orders)
  }),

  http.post('/api/orders', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as Parameters<typeof dbHelpers.createOrder>[0]
    return HttpResponse.json(dbHelpers.createOrder(body), { status: 201 })
  }),

  http.patch('/api/orders/:id', async ({ params, request }) => {
    await delay(300)
    const body = (await request.json()) as Parameters<typeof dbHelpers.updateOrder>[1]
    const order = dbHelpers.updateOrder(params.id as string, body)
    if (!order) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(order)
  }),
]
