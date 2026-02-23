import { http, HttpResponse, delay } from 'msw'
import { db, dbHelpers } from '../db'

export const vehicleHandlers = [
  http.get('/api/vehicles', async () => {
    await delay(300)
    return HttpResponse.json(db.vehicles)
  }),

  http.post('/api/vehicles', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as Parameters<typeof dbHelpers.createVehicle>[0]
    return HttpResponse.json(dbHelpers.createVehicle(body), { status: 201 })
  }),

  http.patch('/api/vehicles/:id', async ({ params, request }) => {
    await delay(300)
    const body = (await request.json()) as Partial<Parameters<typeof dbHelpers.updateVehicle>[1]>
    const vehicle = dbHelpers.updateVehicle(params.id as string, body)
    if (!vehicle) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(vehicle)
  }),

  http.delete('/api/vehicles/:id', async ({ params }) => {
    await delay(300)
    dbHelpers.deleteVehicle(params.id as string)
    return new HttpResponse(null, { status: 204 })
  }),
]
