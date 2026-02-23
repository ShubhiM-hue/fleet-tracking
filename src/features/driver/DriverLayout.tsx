import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useDriverStore } from '@/store/driverStore'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'
import { LogOut, Menu, ClipboardList, MapPin, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import logoSidebar from '@/assets/logo-sidebar.svg'
import logoSidebarLight from '@/assets/logo-sidebar-light.svg'
import logoCollapsed from '@/assets/logo-collapsed.svg'

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatShiftDuration(ms: number): string {
  const totalMins = Math.floor(ms / 60_000)
  const hours = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hours > 0) return `${hours}h ${mins}m`
  if (totalMins === 0) return '<1m'
  return `${mins}m`
}

const navSections: { label: string; items: { to: string; label: string; icon: typeof ClipboardList }[] }[] = [
  {
    label: 'Work',
    items: [
      { to: 'shift', label: 'My Shift', icon: ClipboardList },
      { to: 'map', label: 'Map', icon: MapPin },
    ],
  },
  {
    label: 'History',
    items: [
      { to: 'history', label: 'Shift History', icon: History },
    ],
  },
]

export function DriverLayout() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const { theme, toggleTheme, sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore()
  const { shiftStatus, shiftStartedAt } = useDriverStore()
  const location = useLocation()
  const [, setTick] = useState(0)
  const isActive = shiftStatus === 'active'
  const durationMs = isActive && shiftStartedAt ? Date.now() - shiftStartedAt : 0

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (!isActive) return
    const id = setInterval(() => setTick((n) => n + 1), 60_000)
    return () => clearInterval(id)
  }, [isActive])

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
        aria-label="Driver navigation"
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
              {section.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive ? 'nav-item-active' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {sidebarOpen && <span className="flex-1 min-w-0 truncate">{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {sidebarOpen && isActive && (
          <div className="p-2 pt-0 border-t border-border">
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-500 animate-pulse" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Shift Active</p>
                <p className="text-[9px] font-mono text-emerald-600 dark:text-emerald-500 opacity-90">{formatShiftDuration(durationMs)}</p>
              </div>
            </div>
          </div>
        )}
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 border-b flex items-center justify-between px-4 bg-card shrink-0" role="banner">
          <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Toggle sidebar">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground hidden sm:inline">
              {getGreeting()}, <span className="text-primary font-semibold">{user?.name ?? 'Driver'}</span>
            </p>
            {isActive && (
              <div className="flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 py-1.5 px-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">{formatShiftDuration(durationMs)}</span>
              </div>
            )}
            <div className="flex items-center gap-2 pl-2 border-l border-border" role="group" aria-label="Theme">
              <span className="text-xs text-muted-foreground hidden sm:inline">Dark</span>
              <Switch checked={theme === 'dark'} onCheckedChange={() => toggleTheme()} aria-label="Toggle dark or light theme" />
              <span className="text-xs text-muted-foreground hidden sm:inline">Light</span>
            </div>
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <Avatar className="h-8 w-8" aria-hidden>
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  {user?.name?.slice(0, 2).toUpperCase() ?? 'D'}
                </AvatarFallback>
              </Avatar>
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
