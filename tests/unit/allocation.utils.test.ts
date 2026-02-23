import { describe, it, expect } from 'vitest'
import { hasConflict } from '../../src/lib/allocation.utils'

describe('hasConflict', () => {
  const allocations = [
    { id: 'a1', vehicleId: 'v1', date: '2025-11-24' },
    { id: 'a2', vehicleId: 'v2', date: '2025-11-24' },
  ]

  it('returns true when same vehicle same date', () => {
    expect(hasConflict(allocations, 'v1', '2025-11-24')).toBe(true)
  })

  it('returns false when same vehicle different date', () => {
    expect(hasConflict(allocations, 'v1', '2025-11-25')).toBe(false)
  })

  it('returns false when different vehicle same date', () => {
    expect(hasConflict(allocations, 'v3', '2025-11-24')).toBe(false)
  })

  it('returns false when excluded id matches', () => {
    expect(hasConflict(allocations, 'v1', '2025-11-24', 'a1')).toBe(false)
  })
})
