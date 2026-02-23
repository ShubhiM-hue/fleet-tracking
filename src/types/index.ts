export type Role = 'admin' | 'driver'
export type HubType = 'hub' | 'terminal'
export type Product = 'diesel' | 'petrol' | 'cng'
export type OrderStatus = 'pending' | 'assigned' | 'in-transit' | 'completed' | 'failed'
export type VehicleType = 'Tanker' | 'Truck' | 'Van'
export type DriverStatus = 'available' | 'on-shift' | 'offline'
export type StockLevel = 'critical' | 'low' | 'normal'

export interface Coordinates {
  lat: number
  lng: number
}

export interface Hub {
  id: string
  name: string
  type: HubType
  address: string
  coordinates: Coordinates
  inventory: Partial<Record<Product, number>>
  createdAt: string
}

export interface Driver {
  id: string
  name: string
  license: string
  phone: string
  status: DriverStatus
  currentLocation?: Coordinates
}

export interface Vehicle {
  id: string
  registration: string
  type: VehicleType
  capacity: number
}

export interface Order {
  id: string
  destinationId: string
  product: Product
  quantity: number
  deliveryDate: string
  assignedDriverId?: string
  assignedVehicleId?: string
  status: OrderStatus
  failureReason?: string
  createdAt: string
}

export interface Allocation {
  id: string
  vehicleId: string
  driverId: string
  date: string
  createdAt: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  role: Role
}

export type CreateHubDTO = Omit<Hub, 'id' | 'createdAt'>
export type CreateDriverDTO = Omit<Driver, 'id' | 'status' | 'currentLocation'>
export type CreateVehicleDTO = Omit<Vehicle, 'id'>
export type CreateOrderDTO = Omit<Order, 'id' | 'status' | 'createdAt'>
export type AllocateDTO = Omit<Allocation, 'id' | 'createdAt'>
