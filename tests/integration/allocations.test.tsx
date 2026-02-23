import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AllocationsPage } from '../../src/features/allocations/AllocationsPage'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient()
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        {children}
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Allocations', () => {
  it('renders page and allocate button', async () => {
    render(<AllocationsPage />, { wrapper })
    expect(screen.getByRole('heading', { name: /allocations/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /allocate vehicle/i })).toBeInTheDocument()
  })
})
