import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { Providers } from '../../src/app/providers'
import { routes } from '../../src/app/router'
import { useAuthStore } from '../../src/store/authStore'

function AppWithRouter() {
  const memoryRouter = createMemoryRouter(routes, { initialEntries: ['/login'] })
  return (
    <Providers>
      <RouterProvider router={memoryRouter} />
    </Providers>
  )
}

describe('Fleet Map', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  it('admin can open Fleet Map and see Live Fleet Map with filters', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })
    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'admin@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'admin123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /fleet map/i })
    await user.click(screen.getByRole('link', { name: /fleet map/i }))

    expect(await screen.findByRole('heading', { name: /live fleet map/i })).toBeInTheDocument()
    expect(screen.getByText(/vehicles · auto-refresh 30s/i)).toBeInTheDocument()
  })
})
