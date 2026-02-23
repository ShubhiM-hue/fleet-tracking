import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LoginPage } from '../../src/features/auth/LoginPage'

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient()
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/login']}>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Login', () => {
  it('shows error on invalid credentials', async () => {
    const user = userEvent.setup()
    render(<LoginPage />, { wrapper })
    await user.type(screen.getByPlaceholderText(/you@company\.com/i), 'wrong@fleet.com')
    await user.type(screen.getByPlaceholderText(/••••••••/), 'wrong')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument()
  })

  it('shows demo credentials', () => {
    render(<LoginPage />, { wrapper })
    expect(screen.getByText(/admin@fleet\.com/i)).toBeInTheDocument()
    expect(screen.getByText(/john@fleet\.com/i)).toBeInTheDocument()
  })
})
