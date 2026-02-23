import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AllocationForm } from '../../src/features/allocations/AllocationForm'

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

describe('Allocation 409', () => {
  it('shows error when allocating same vehicle twice on same date', async () => {
    const user = userEvent.setup()
    render(
      <AllocationForm selectedDate="2025-11-24" onSuccess={() => {}} />,
      { wrapper }
    )

    await screen.findByLabelText(/vehicle/i)
    const vehicleCombobox = screen.getAllByRole('combobox')[0]
    await user.click(vehicleCombobox)
    const trk101 = await screen.findByRole('option', { name: /TRK-101/i })
    await user.click(trk101)

    const driverCombobox = screen.getAllByRole('combobox')[1]
    await user.click(driverCombobox)
    const janeDoe = await screen.findByRole('option', { name: /jane doe/i })
    await user.click(janeDoe)

    await user.click(screen.getByRole('button', { name: /allocate/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/vehicle is already allocated on 2025-11-24/i)
  })
})
