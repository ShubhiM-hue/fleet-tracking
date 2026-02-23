import { http, HttpResponse, delay } from 'msw'
import { db, dbHelpers } from '../db'

export const driverHandlers = [
  http.get('/api/drivers', async () => {
    await delay(300)
    return HttpResponse.json(db.drivers)
  }),

  http.post('/api/drivers', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as Parameters<typeof dbHelpers.createDriver>[0]
    return HttpResponse.json(dbHelpers.createDriver(body), { status: 201 })
  }),

  http.patch('/api/drivers/:id', async ({ params, request }) => {
    await delay(300)
    const body = (await request.json()) as Partial<Parameters<typeof dbHelpers.updateDriver>[1]>
    const driver = dbHelpers.updateDriver(params.id as string, body)
    if (!driver) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(driver)
  }),

  http.delete('/api/drivers/:id', async ({ params }) => {
    await delay(300)
    dbHelpers.deleteDriver(params.id as string)
    return new HttpResponse(null, { status: 204 })
  }),
]
