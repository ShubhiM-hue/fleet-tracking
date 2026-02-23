import type { StockLevel } from '../types'

export function getStockLevel(qty: number): StockLevel {
  if (qty < 1000) return 'critical'
  if (qty < 3000) return 'low'
  return 'normal'
}

export const STOCK_CONFIG: Record<StockLevel, { label: string; className: string }> = {
  critical: { label: 'Critical', className: 'bg-red-500/10 text-red-400 border-red-500/20' },
  low: { label: 'Low', className: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  normal: { label: 'Normal', className: 'bg-green-500/10 text-green-400 border-green-500/20' },
}
