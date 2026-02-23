import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { Providers } from '../../src/app/providers'
import { routes } from '../../src/app/router'
import { useAuthStore } from '../../src/store/authStore'
import { useDriverStore } from '../../src/store/driverStore'

function AppWithRouter() {
  const memoryRouter = createMemoryRouter(routes, { initialEntries: ['/login'] })
  return (
    <Providers>
      <RouterProvider router={memoryRouter} />
    </Providers>
  )
}

describe('Driver flow: login, start shift, map, history', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
    useDriverStore.getState().endShift()
  })

  it('login as driver, see My Shift, start shift, open Map and Shift History', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })

    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'john@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'driver123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /my shift/i })
    expect(screen.getByRole('link', { name: /map/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /shift history/i })).toBeInTheDocument()

    await screen.findByRole('button', { name: /start shift/i })
    await user.click(screen.getByRole('button', { name: /start shift/i }))

    expect(await screen.findByRole('button', { name: /end shift/i })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /^map$/i }))
    expect(await screen.findByRole('button', { name: /send gps update/i })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /^shift history$/i }))
    expect(await screen.findByRole('heading', { name: /shift history/i })).toBeInTheDocument()
  })
})
