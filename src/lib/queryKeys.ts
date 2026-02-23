export const QK = {
  hubs: ['hubs'] as const,
  drivers: ['drivers'] as const,
  vehicles: ['vehicles'] as const,
  orders: (filters: Record<string, string> = {}) => ['orders', filters] as const,
  allocations: (filters: Record<string, string> = {}) => ['allocations', filters] as const,
}
