import { useAuthStore } from '../store/authStore'

const BASE = '/api'

function userFacingMessage(serverMessage: string | undefined, statusText: string): string {
  const msg = (serverMessage ?? statusText).trim()
  if (!msg) return 'Something went wrong. Please try again.'
  const technical = /(Unexpected|JSON|SyntaxError|Failed to execute|at \w+\.|\.ts:\d+|\.js:\d+|ECONNREFUSED|ENOTFOUND|fetch failed)/i
  if (technical.test(msg) || msg.length > 200) return statusText || 'Something went wrong. Please try again.'
  return msg
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    const message = userFacingMessage((err as { message?: string }).message, res.statusText || 'Request failed')
    const e = new Error(message) as Error & { status?: number }
    e.status = res.status
    throw e
  }
  if (res.status === 204) return null as T
  const text = await res.text()
  if (!text.length) return null as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error('Invalid response from server')
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
}
