import { http, HttpResponse, delay } from 'msw'

const USERS = [
  { id: 'admin-1', email: 'admin@fleet.com', password: 'admin123',
    role: 'admin' as const, name: 'Fleet Admin' },
  { id: 'driver-1', email: 'john@fleet.com', password: 'driver123',
    role: 'driver' as const, name: 'John Smith' },
  { id: 'driver-2', email: 'jane@fleet.com', password: 'driver123',
    role: 'driver' as const, name: 'Jane Doe' },
]

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    await delay(400)
    const { email, password } = (await request.json()) as { email: string; password: string }
    const user = USERS.find(u => u.email === email && u.password === password)
    if (!user) return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 })
    const { password: _p, ...safeUser } = user
    const token = btoa(JSON.stringify({ userId: user.id, role: user.role }))
    return HttpResponse.json({ user: safeUser, token })
  }),

  http.post('/api/auth/logout', async () => {
    await delay(200)
    return HttpResponse.json({ success: true })
  }),
]
