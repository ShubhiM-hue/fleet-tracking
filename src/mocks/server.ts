import { setupServer } from 'msw/node'
import { authHandlers } from './handlers/auth.handlers'
import { hubHandlers } from './handlers/hubs.handlers'
import { driverHandlers } from './handlers/drivers.handlers'
import { vehicleHandlers } from './handlers/vehicles.handlers'
import { orderHandlers } from './handlers/orders.handlers'
import { allocationHandlers } from './handlers/allocations.handlers'

export const server = setupServer(
  ...authHandlers,
  ...hubHandlers,
  ...driverHandlers,
  ...vehicleHandlers,
  ...orderHandlers,
  ...allocationHandlers,
)
