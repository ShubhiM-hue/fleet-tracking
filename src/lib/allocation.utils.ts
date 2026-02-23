export function hasConflict(
  allocations: { vehicleId: string; date: string; id: string }[],
  vehicleId: string,
  date: string,
  excludeId?: string
): boolean {
  return allocations.some(
    a => a.vehicleId === vehicleId && a.date === date && a.id !== excludeId
  )
}
