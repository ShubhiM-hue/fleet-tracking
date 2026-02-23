import { http, HttpResponse, delay } from 'msw'
import { db, dbHelpers } from '../db'

export const hubHandlers = [
  http.get('/api/hubs', async () => {
    await delay(300)
    return HttpResponse.json(db.hubs)
  }),

  http.post('/api/hubs', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as Parameters<typeof dbHelpers.createHub>[0]
    return HttpResponse.json(dbHelpers.createHub(body), { status: 201 })
  }),

  http.patch('/api/hubs/:id', async ({ params, request }) => {
    await delay(300)
    const body = (await request.json()) as Partial<Parameters<typeof dbHelpers.updateHub>[1]>
    const hub = dbHelpers.updateHub(params.id as string, body)
    if (!hub) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(hub)
  }),

  http.delete('/api/hubs/:id', async ({ params }) => {
    await delay(300)
    dbHelpers.deleteHub(params.id as string)
    return new HttpResponse(null, { status: 204 })
  }),
]
