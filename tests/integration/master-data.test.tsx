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

describe('Master Data', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  it('admin can open Hubs, Drivers, and Vehicles and see list pages with add actions', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })
    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'admin@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'admin123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /hubs & terminals/i })
    await user.click(screen.getByRole('link', { name: /hubs & terminals/i }))
    expect(await screen.findByRole('heading', { name: /hubs & terminals/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add hub/i })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /^drivers$/i }))
    expect(await screen.findByRole('heading', { name: /^drivers$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add driver/i })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /^vehicles$/i }))
    expect(await screen.findByRole('heading', { name: /^vehicles$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add vehicle/i })).toBeInTheDocument()
  })
})
