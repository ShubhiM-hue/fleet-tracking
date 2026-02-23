import { create } from 'zustand'
import type { Coordinates } from '../types'

type ShiftStatus = 'idle' | 'active' | 'ended'

interface DriverStore {
  shiftStatus: ShiftStatus
  shiftStartedAt: number | null
  currentLocation: Coordinates | null
  lastGpsAt: number | null
  startShift: (initialLocation: Coordinates) => void
  endShift: () => void
  setCurrentLocation: (loc: Coordinates | null) => void
  sendGPSUpdate: () => Coordinates | null
}

export const useDriverStore = create<DriverStore>()((set, get) => ({
  shiftStatus: 'idle',
  shiftStartedAt: null,
  currentLocation: null,
  lastGpsAt: null,
  startShift: (loc) => set({ shiftStatus: 'active', currentLocation: loc, shiftStartedAt: Date.now(), lastGpsAt: Date.now() }),
  endShift: () => set({ shiftStatus: 'ended', shiftStartedAt: null, lastGpsAt: null }),
  setCurrentLocation: (loc) => set({ currentLocation: loc }),
  sendGPSUpdate: () => {
    const loc = get().currentLocation
    if (!loc) return null
    const updated = {
      lat: loc.lat + (Math.random() - 0.5) * 0.002,
      lng: loc.lng + (Math.random() - 0.5) * 0.002,
    }
    set({ currentLocation: updated, lastGpsAt: Date.now() })
    return updated
  },
}))
