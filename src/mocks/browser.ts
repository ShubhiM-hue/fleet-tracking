import { setupWorker } from 'msw/browser'
import { authHandlers } from './handlers/auth.handlers'
import { hubHandlers } from './handlers/hubs.handlers'
import { driverHandlers } from './handlers/drivers.handlers'
import { vehicleHandlers } from './handlers/vehicles.handlers'
import { orderHandlers } from './handlers/orders.handlers'
import { allocationHandlers } from './handlers/allocations.handlers'

export const worker = setupWorker(
  ...authHandlers,
  ...hubHandlers,
  ...driverHandlers,
  ...vehicleHandlers,
  ...orderHandlers,
  ...allocationHandlers,
)
