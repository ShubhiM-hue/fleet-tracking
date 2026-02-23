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

describe('Orders flow', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  it('admin can open Create Order sheet from Orders page', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })
    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'admin@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'admin123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /orders/i })
    await user.click(screen.getByRole('link', { name: /orders/i }))

    await screen.findByRole('heading', { name: /orders/i })
    await user.click(screen.getByRole('button', { name: /create order/i }))

    expect(await screen.findByRole('heading', { name: /create order/i })).toBeInTheDocument()
  })

  it('admin can open Assign Driver modal for a pending order', async () => {
    const user = userEvent.setup()
    render(<AppWithRouter />)

    await screen.findByRole('heading', { name: /welcome back/i })
    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'admin@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'admin123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await screen.findByRole('link', { name: /orders/i })
    await user.click(screen.getByRole('link', { name: /orders/i }))

    await screen.findByRole('heading', { name: /orders/i })
    const assignButtons = await screen.findAllByRole('button', { name: /assign/i })
    expect(assignButtons.length).toBeGreaterThan(0)
    await user.click(assignButtons[0])

    expect(await screen.findByRole('dialog', { name: /assign driver/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /assign driver/i })).toBeInTheDocument()
    const comboboxes = screen.getAllByRole('combobox')
    expect(comboboxes.length).toBeGreaterThanOrEqual(2)
  })
})
