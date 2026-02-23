import { describe, it, expect } from 'vitest'
import { getStockLevel } from '../../src/lib/inventory.utils'

describe('getStockLevel', () => {
  it('returns critical for qty < 1000', () => {
    expect(getStockLevel(0)).toBe('critical')
    expect(getStockLevel(500)).toBe('critical')
    expect(getStockLevel(999)).toBe('critical')
  })

  it('returns low for qty >= 1000 and < 3000', () => {
    expect(getStockLevel(1000)).toBe('low')
    expect(getStockLevel(2000)).toBe('low')
    expect(getStockLevel(2999)).toBe('low')
  })

  it('returns normal for qty >= 3000', () => {
    expect(getStockLevel(3000)).toBe('normal')
    expect(getStockLevel(10000)).toBe('normal')
  })

  it('boundary values', () => {
    expect(getStockLevel(999)).toBe('critical')
    expect(getStockLevel(1000)).toBe('low')
    expect(getStockLevel(2999)).toBe('low')
    expect(getStockLevel(3000)).toBe('normal')
  })
})
