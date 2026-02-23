import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { LogOut, Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import logoSidebar from '@/assets/logo-sidebar.svg'
import logoSidebarLight from '@/assets/logo-sidebar-light.svg'
import logoCollapsed from '@/assets/logo-collapsed.svg'
import navFleetMap from '@/assets/nav-fleet-map.svg'
import navInventory from '@/assets/nav-inventory.svg'
import navHubs from '@/assets/nav-hubs.svg'
import navDrivers from '@/assets/nav-drivers.svg'
import navVehicles from '@/assets/nav-vehicles.svg'
import navOrders from '@/assets/nav-orders.svg'
import navAllocations from '@/assets/nav-allocations.svg'

const navSections: { label: string; items: { to: string; label: string; icon: string }[] }[] = [
  {
    label: 'Overview',
    items: [
      { to: 'fleet-map', label: 'Fleet Map', icon: navFleetMap },
      { to: 'inventory', label: 'Inventory', icon: navInventory },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { to: 'hubs', label: 'Hubs & Terminals', icon: navHubs },
      { to: 'drivers', label: 'Drivers', icon: navDrivers },
      { to: 'vehicles', label: 'Vehicles', icon: navVehicles },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: 'orders', label: 'Orders', icon: navOrders },
      { to: 'allocations', label: 'Allocations', icon: navAllocations },
    ],
  },
]

export function AdminLayout() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const { theme, toggleTheme, sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore()
  const location = useLocation()

  const { data: drivers = [] } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<{ id: string; status: string }[]>('/drivers'),
  })
  const { data: orders = [] } = useQuery({
    queryKey: QK.orders({}),
    queryFn: () => api.get<{ status: string }[]>('/orders'),
  })

  const activeDriverCount = drivers.filter((d) => d.status === 'on-shift' || d.status === 'available').length
  const pendingOrderCount = orders.filter((o) => o.status === 'pending').length

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    if (mq.matches) setSidebarOpen(false)
  }, [location.pathname, setSidebarOpen])

  return (
    <div className="flex h-screen bg-background">
      {sidebarOpen && (
        <button
          type="button"
          onClick={toggleSidebar}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label="Close sidebar"
        />
      )}
      <aside
        className={cn(
          'fixed md:relative inset-y-0 left-0 z-40 border-r bg-card flex flex-col transition-[width]',
          sidebarOpen ? 'w-56' : 'w-0 md:w-16 overflow-hidden md:overflow-visible'
        )}
        aria-label="Sidebar"
      >
        <div className="flex h-14 items-center justify-center border-b px-3">
          {sidebarOpen ? (
            <img src={theme === 'dark' ? logoSidebar : logoSidebarLight} alt="FleetTrack" className="h-8 w-auto max-w-[180px] object-contain" />
          ) : (
            <img src={logoCollapsed} alt="FleetTrack" className="h-8 w-8 object-contain" />
          )}
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-auto" aria-label="Main navigation">
          {navSections.map((section) => (
            <div key={section.label}>
              {sidebarOpen && (
                <div className="px-3 pt-3 pb-1 text-[9px] font-bold text-muted-foreground uppercase tracking-wider" role="presentation">
                  {section.label}
                </div>
              )}
              {section.items.map(({ to, label, icon: iconSrc }) => (
                <NavLink
                  key={to}
                  to={to}
                  aria-label={to === 'orders' && pendingOrderCount > 0 ? `${label} (${pendingOrderCount} pending)` : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive ? 'nav-item-active' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )
                  }
                >
                  <img src={iconSrc} alt="" className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
                  {sidebarOpen && <span className="flex-1 min-w-0 truncate">{label}</span>}
                  {sidebarOpen && to === 'orders' && pendingOrderCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-md font-mono" aria-hidden>
                      {pendingOrderCount > 99 ? '99+' : pendingOrderCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {sidebarOpen && (
          <div className="p-2 pt-0 border-t border-border bg-muted/50">
            <div className="flex justify-between items-center px-2 py-1.5 rounded-md bg-card border border-border text-[10px] mb-1.5 shadow-sm">
              <span className="text-muted-foreground">Active Drivers</span>
              <span className="font-bold font-mono text-success">{activeDriverCount} / {drivers.length}</span>
            </div>
            <div className="flex justify-between items-center px-2 py-1.5 rounded-md bg-card border border-border text-[10px] shadow-sm">
              <span className="text-muted-foreground">Pending Orders</span>
              <span className="font-bold font-mono text-warning">{pendingOrderCount}</span>
            </div>
          </div>
        )}
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 border-b flex items-center justify-between px-4 bg-card" role="banner">
          <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Toggle sidebar">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2" role="group" aria-label="Theme">
              <span className="text-sm text-muted-foreground">Dark</span>
              <Switch checked={theme === 'dark'} onCheckedChange={() => toggleTheme()} aria-label="Toggle dark or light theme" />
              <span className="text-sm text-muted-foreground">Light</span>
            </div>
            <div className="flex items-center gap-2 pl-2 border-l">
              <Avatar className="h-8 w-8" aria-hidden>
                <AvatarFallback className="text-xs">
                  {user?.name?.slice(0, 2).toUpperCase() ?? 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium hidden sm:inline">{user?.name}</span>
              <Button variant="ghost" size="icon" onClick={() => logout()} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6 min-w-0" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
