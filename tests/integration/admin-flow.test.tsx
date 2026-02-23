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

describe('Admin flow: login then orders', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  it('login as admin then navigate to orders and see Create Order', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })

    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'admin@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'admin123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /orders/i })
    await user.click(screen.getByRole('link', { name: /orders/i }))

    expect(await screen.findByRole('heading', { name: /orders/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /create order/i })).toBeInTheDocument()
  })
})
