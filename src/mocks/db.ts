import type { Hub, Driver, Vehicle, Order, Allocation } from '../types'

export const db = {
  hubs: [
    {
      id: 'hub-1', name: 'Downtown Distribution Hub', type: 'hub' as const,
      address: '123 Main St, New York, NY',
      coordinates: { lat: 40.7128, lng: -74.006 },
      inventory: { diesel: 15000, petrol: 12000 },
      createdAt: '2025-01-01T00:00:00Z',
    },
    {
      id: 'hub-2', name: 'Westside Logistics Center', type: 'hub' as const,
      address: '450 West Ave, Los Angeles, CA',
      coordinates: { lat: 34.0522, lng: -118.2437 },
      inventory: { diesel: 800, petrol: 500 },
      createdAt: '2025-01-02T00:00:00Z',
    },
    {
      id: 'terminal-1', name: 'North Terminal', type: 'terminal' as const,
      address: '789 North Blvd, Chicago, IL',
      coordinates: { lat: 41.8781, lng: -87.6298 },
      inventory: { diesel: 5000, petrol: 3000, cng: 2000 },
      createdAt: '2025-01-03T00:00:00Z',
    },
    {
      id: 'terminal-2', name: 'South Terminal', type: 'terminal' as const,
      address: '321 South Rd, Houston, TX',
      coordinates: { lat: 29.7604, lng: -95.3698 },
      inventory: { diesel: 2500, petrol: 1800 },
      createdAt: '2025-01-04T00:00:00Z',
    },
    {
      id: 'terminal-3', name: 'East Terminal', type: 'terminal' as const,
      address: '654 East St, Philadelphia, PA',
      coordinates: { lat: 39.9526, lng: -75.1652 },
      inventory: { diesel: 400, petrol: 200 },
      createdAt: '2025-01-05T00:00:00Z',
    },
  ] as Hub[],

  drivers: [
    { id: 'driver-1', name: 'John Smith', license: 'DL-123456', phone: '+1-555-0100',
      status: 'available' as const, currentLocation: { lat: 40.72, lng: -74.01 } },
    { id: 'driver-2', name: 'Jane Doe', license: 'DL-234567', phone: '+1-555-0200',
      status: 'on-shift' as const, currentLocation: { lat: 34.06, lng: -118.25 } },
    { id: 'driver-3', name: 'Bob Johnson', license: 'DL-345678', phone: '+1-555-0300',
      status: 'available' as const, currentLocation: { lat: 41.88, lng: -87.63 } },
    { id: 'driver-4', name: 'Alice Brown', license: 'DL-456789', phone: '+1-555-0400',
      status: 'offline' as const },
    { id: 'driver-5', name: 'Charlie Wilson', license: 'DL-567890', phone: '+1-555-0500',
      status: 'on-shift' as const, currentLocation: { lat: 29.77, lng: -95.37 } },
  ] as Driver[],

  vehicles: [
    { id: 'vehicle-1', registration: 'TRK-101', type: 'Tanker' as const, capacity: 8000 },
    { id: 'vehicle-2', registration: 'TRK-102', type: 'Tanker' as const, capacity: 10000 },
    { id: 'vehicle-3', registration: 'TRK-103', type: 'Truck' as const, capacity: 5000 },
    { id: 'vehicle-4', registration: 'VAN-201', type: 'Van' as const, capacity: 2000 },
    { id: 'vehicle-5', registration: 'TRK-104', type: 'Truck' as const, capacity: 6000 },
  ] as Vehicle[],

  orders: [
    { id: 'order-1', destinationId: 'terminal-1', product: 'diesel' as const,
      quantity: 5000, deliveryDate: '2025-11-24', assignedDriverId: 'driver-1',
      assignedVehicleId: 'vehicle-1', status: 'assigned' as const,
      createdAt: '2025-11-20T08:00:00Z' },
    { id: 'order-2', destinationId: 'terminal-2', product: 'petrol' as const,
      quantity: 3000, deliveryDate: '2025-11-24', assignedDriverId: 'driver-2',
      assignedVehicleId: 'vehicle-2', status: 'in-transit' as const,
      createdAt: '2025-11-20T09:00:00Z' },
    { id: 'order-3', destinationId: 'hub-2', product: 'diesel' as const,
      quantity: 8000, deliveryDate: '2025-11-25', status: 'pending' as const,
      createdAt: '2025-11-20T10:00:00Z' },
    { id: 'order-4', destinationId: 'terminal-3', product: 'cng' as const,
      quantity: 2000, deliveryDate: '2025-11-23', assignedDriverId: 'driver-5',
      status: 'completed' as const, createdAt: '2025-11-19T08:00:00Z' },
    { id: 'order-5', destinationId: 'terminal-1', product: 'petrol' as const,
      quantity: 1500, deliveryDate: '2025-11-23', assignedDriverId: 'driver-4',
      status: 'failed' as const, failureReason: 'Vehicle breakdown',
      createdAt: '2025-11-19T09:00:00Z' },
  ] as Order[],

  allocations: [
    { id: 'alloc-1', vehicleId: 'vehicle-1', driverId: 'driver-1',
      date: '2025-11-24', createdAt: '2025-11-20T07:00:00Z' },
    { id: 'alloc-2', vehicleId: 'vehicle-2', driverId: 'driver-2',
      date: '2025-11-24', createdAt: '2025-11-20T07:30:00Z' },
    { id: 'alloc-3', vehicleId: 'vehicle-5', driverId: 'driver-5',
      date: '2025-11-24', createdAt: '2025-11-20T08:00:00Z' },
  ] as Allocation[],
}

let counter = 100
const genId = (prefix: string) => `${prefix}-${++counter}`

export const dbHelpers = {
  isVehicleAllocated: (vehicleId: string, date: string, excludeId?: string) =>
    db.allocations.some(a =>
      a.vehicleId === vehicleId && a.date === date && a.id !== excludeId
    ),

  createHub: (data: Omit<Hub, 'id' | 'createdAt'>) => {
    const hub: Hub = { ...data, id: genId('hub'), createdAt: new Date().toISOString() }
    db.hubs.push(hub)
    return hub
  },

  updateHub: (id: string, data: Partial<Hub>) => {
    const i = db.hubs.findIndex(h => h.id === id)
    if (i === -1) return null
    db.hubs[i] = { ...db.hubs[i], ...data }
    return db.hubs[i]
  },

  deleteHub: (id: string) => {
    const i = db.hubs.findIndex(h => h.id === id)
    if (i === -1) return false
    db.hubs.splice(i, 1)
    return true
  },

  createDriver: (data: Omit<Driver, 'id' | 'status'>) => {
    const driver: Driver = { ...data, id: genId('driver'), status: 'available' }
    db.drivers.push(driver)
    return driver
  },

  updateDriver: (id: string, data: Partial<Driver>) => {
    const i = db.drivers.findIndex(d => d.id === id)
    if (i === -1) return null
    db.drivers[i] = { ...db.drivers[i], ...data }
    return db.drivers[i]
  },

  deleteDriver: (id: string) => {
    const i = db.drivers.findIndex(d => d.id === id)
    if (i === -1) return false
    db.drivers.splice(i, 1)
    return true
  },

  createVehicle: (data: Omit<Vehicle, 'id'>) => {
    const vehicle: Vehicle = { ...data, id: genId('vehicle') }
    db.vehicles.push(vehicle)
    return vehicle
  },

  updateVehicle: (id: string, data: Partial<Vehicle>) => {
    const i = db.vehicles.findIndex(v => v.id === id)
    if (i === -1) return null
    db.vehicles[i] = { ...db.vehicles[i], ...data }
    return db.vehicles[i]
  },

  deleteVehicle: (id: string) => {
    const i = db.vehicles.findIndex(v => v.id === id)
    if (i === -1) return false
    db.vehicles.splice(i, 1)
    return true
  },

  createOrder: (data: Omit<Order, 'id' | 'status' | 'createdAt'>) => {
    const order: Order = {
      ...data, id: genId('order'),
      status: 'pending', createdAt: new Date().toISOString(),
    }
    db.orders.push(order)
    return order
  },

  updateOrder: (id: string, data: Partial<Order>) => {
    const i = db.orders.findIndex(o => o.id === id)
    if (i === -1) return null
    db.orders[i] = { ...db.orders[i], ...data }
    if (data.status === 'completed') {
      const order = db.orders[i]
      const hub = db.hubs.find(h => h.id === order.destinationId)
      if (hub && hub.inventory[order.product] !== undefined) {
        hub.inventory[order.product] = Math.max(
          0, (hub.inventory[order.product] ?? 0) - order.quantity
        )
      }
    }
    return db.orders[i]
  },

  createAllocation: (data: Omit<Allocation, 'id' | 'createdAt'>) => {
    const allocation: Allocation = {
      ...data, id: genId('alloc'), createdAt: new Date().toISOString(),
    }
    db.allocations.push(allocation)
    return allocation
  },

  deleteAllocation: (id: string) => {
    const i = db.allocations.findIndex(a => a.id === id)
    if (i === -1) return false
    db.allocations.splice(i, 1)
    return true
  },

  driftDriverLocations: () => {
    db.drivers
      .filter(d => d.status === 'on-shift' && d.currentLocation)
      .forEach(d => {
        d.currentLocation = {
          lat: d.currentLocation!.lat + (Math.random() - 0.5) * 0.002,
          lng: d.currentLocation!.lng + (Math.random() - 0.5) * 0.002,
        }
      })
  },
}
