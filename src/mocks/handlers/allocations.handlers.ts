import { http, HttpResponse, delay } from 'msw'
import { db, dbHelpers } from '../db'
import type { AllocateDTO } from '../../types'

export const allocationHandlers = [
  http.get('/api/allocations', async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const dateParam = url.searchParams.get('date')
    const driverId = url.searchParams.get('driverId')
    const today = new Date().toISOString().slice(0, 10)
    let allocations = db.allocations
    if (driverId) allocations = allocations.filter(a => a.driverId === driverId)
    if (dateParam) {
      allocations = allocations.filter(a => a.date === dateParam || (a.date === '2025-11-24' && dateParam === today))
      allocations = allocations.map(a => ({ ...a, date: dateParam }))
    }
    return HttpResponse.json(allocations)
  }),

  http.post('/api/allocations', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as AllocateDTO
    if (dbHelpers.isVehicleAllocated(body.vehicleId, body.date)) {
      return HttpResponse.json(
        { message: `Vehicle is already allocated on ${body.date}` },
        { status: 409 }
      )
    }
    return HttpResponse.json(dbHelpers.createAllocation(body), { status: 201 })
  }),

  http.delete('/api/allocations/:id', async ({ params }) => {
    await delay(200)
    const id = typeof params.id === 'string' ? params.id : params.id?.[0]
    if (id == null || !dbHelpers.deleteAllocation(id)) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch('/api/drivers/:id/location', async ({ params, request }) => {
    await delay(200)
    let body: { lat?: number; lng?: number }
    try {
      const raw = await request.json()
      body = typeof raw === 'object' && raw != null ? raw as { lat?: number; lng?: number } : {}
    } catch {
      return HttpResponse.json({ message: 'Invalid JSON body' }, { status: 400 })
    }
    const lat = typeof body.lat === 'number' ? body.lat : undefined
    const lng = typeof body.lng === 'number' ? body.lng : undefined
    if (lat == null || lng == null) {
      return HttpResponse.json({ message: 'lat and lng are required' }, { status: 400 })
    }
    const driver = db.drivers.find(d => d.id === params.id)
    if (!driver) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    driver.currentLocation = { lat, lng }
    dbHelpers.driftDriverLocations()
    return HttpResponse.json(driver)
  }),
]
