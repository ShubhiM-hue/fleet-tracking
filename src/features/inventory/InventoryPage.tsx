import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Hub } from '@/types'
import { getStockLevel, STOCK_CONFIG } from '@/lib/inventory.utils'
import { DataTable } from '@/components/DataTable'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

const STOCK_BAR_MAX = 20_000
const columnHelper = createColumnHelper<Hub>()

function getHubOverallLevel(hub: Hub | undefined): 'critical' | 'low' | 'normal' {
  if (!hub?.inventory) return 'normal'
  const levels = (['diesel', 'petrol', 'cng'] as const)
    .map((p) => hub.inventory[p] ?? 0)
    .map(getStockLevel)
  if (levels.includes('critical')) return 'critical'
  if (levels.includes('low')) return 'low'
  return 'normal'
}

export function InventoryPage() {
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'hub' | 'terminal' | 'alerts'>('all')

  const { data: hubs = [], isLoading } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  useEffect(() => {
    const id = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(id)
  }, [search])

  const filtered = useMemo(() => {
    let list = hubs
    if (searchDebounced) {
      const q = searchDebounced.toLowerCase()
      list = list.filter(
        (h) =>
          h.name.toLowerCase().includes(q) ||
          (h.address && h.address.toLowerCase().includes(q))
      )
    }
    if (typeFilter === 'hub') list = list.filter((h) => h.type === 'hub')
    if (typeFilter === 'terminal') list = list.filter((h) => h.type === 'terminal')
    if (typeFilter === 'alerts') list = list.filter((h) => getHubOverallLevel(h) === 'critical')
    return list
  }, [hubs, searchDebounced, typeFilter])

  const summary = useMemo(() => {
    const hubCount = hubs.filter((h) => h.type === 'hub').length
    const terminalCount = hubs.filter((h) => h.type === 'terminal').length
    let criticalCount = 0
    let lowCount = 0
    let normalCount = 0
    hubs.forEach((h) => {
      const level = getHubOverallLevel(h)
      if (level === 'critical') criticalCount++
      else if (level === 'low') lowCount++
      else normalCount++
    })
    return { hubCount, terminalCount, criticalCount, lowCount, normalCount, total: hubs.length }
  }, [hubs])

  const columns = [
    columnHelper.accessor('name', {
      header: 'Location',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-[13px] text-foreground">{row.original.name}</div>
          {row.original.address && (
            <div className="text-[10px] text-muted-foreground mt-0.5">{row.original.address}</div>
          )}
        </div>
      ),
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      cell: (c) => (
        <span
          className={
            c.getValue() === 'hub'
              ? 'inline-flex items-center gap-1 py-0.5 px-2 rounded-md text-[10px] font-bold bg-primary/10 text-primary border border-primary/20'
              : 'inline-flex items-center gap-1 py-0.5 px-2 rounded-md text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
          }
        >
          {c.getValue() === 'hub' ? 'Hub' : 'Terminal'}
        </span>
      ),
    }),
    columnHelper.accessor((r) => r.inventory.diesel ?? 0, {
      id: 'diesel',
      header: 'Diesel Stock',
      cell: ({ row }) => {
        const qty = row.original.inventory?.diesel ?? 0
        const level = getStockLevel(qty)
        const pct = Math.min(100, (qty / STOCK_BAR_MAX) * 100)
        const barColor =
          level === 'critical'
            ? 'bg-destructive'
            : level === 'low'
              ? 'bg-warning'
              : 'bg-success'
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-muted rounded-sm overflow-hidden shrink-0">
              <div className={`h-full rounded-sm ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span
              className={`font-mono text-[11px] font-bold min-w-[55px] ${
                level === 'critical'
                  ? 'text-destructive'
                  : level === 'low'
                    ? 'text-warning'
                    : 'text-success'
              }`}
            >
              {qty > 0 ? `${qty.toLocaleString()} L` : '—'}
            </span>
          </div>
        )
      },
    }),
    columnHelper.accessor((r) => r.inventory.petrol ?? 0, {
      id: 'petrol',
      header: 'Petrol Stock',
      cell: ({ row }) => {
        const qty = row.original.inventory?.petrol ?? 0
        const level = getStockLevel(qty)
        const pct = Math.min(100, (qty / STOCK_BAR_MAX) * 100)
        const barColor =
          level === 'critical' ? 'bg-destructive' : level === 'low' ? 'bg-warning' : 'bg-success'
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-muted rounded-sm overflow-hidden shrink-0">
              <div className={`h-full rounded-sm ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span
              className={`font-mono text-[11px] font-bold min-w-[55px] ${
                level === 'critical' ? 'text-destructive' : level === 'low' ? 'text-warning' : 'text-success'
              }`}
            >
              {qty > 0 ? `${qty.toLocaleString()} L` : '—'}
            </span>
          </div>
        )
      },
    }),
    columnHelper.accessor((r) => r.inventory.cng ?? 0, {
      id: 'cng',
      header: 'CNG Stock',
      cell: ({ row }) => {
        const qty = row.original.inventory?.cng ?? 0
        if (qty === 0 && row.original.inventory?.cng === undefined) return <span className="text-muted-foreground text-[11px]">—</span>
        const level = getStockLevel(qty)
        const pct = Math.min(100, (qty / STOCK_BAR_MAX) * 100)
        const barColor =
          level === 'critical' ? 'bg-destructive' : level === 'low' ? 'bg-warning' : 'bg-success'
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-muted rounded-sm overflow-hidden shrink-0">
              <div className={`h-full rounded-sm ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span
              className={`font-mono text-[11px] font-bold min-w-[55px] ${
                level === 'critical' ? 'text-destructive' : level === 'low' ? 'text-warning' : 'text-success'
              }`}
            >
              {qty.toLocaleString()} L
            </span>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: 'overall',
      header: 'Overall Status',
      cell: ({ row }) => {
        const level = getHubOverallLevel(row.original)
        const cfg = STOCK_CONFIG[level]
        const pillLabel =
          level === 'critical' ? 'Critical' : level === 'low' ? 'Low' : 'Normal'
        const pillIcon = level === 'critical' ? '🚨 ' : level === 'low' ? '⚠ ' : '✓ '
        return (
          <span
            className={`inline-flex items-center gap-1 py-0.5 px-2 rounded-lg text-[10px] font-bold uppercase tracking-wide ${cfg.className}`}
          >
            {pillIcon}{pillLabel}
          </span>
        )
      },
    }),
  ]

  return (
    <>
      <div className="pt-4 pb-0 px-0">
        <h1 className="text-[20px] font-bold tracking-tight">Inventory Dashboard</h1>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">
          {summary.total} locations · {summary.criticalCount} critical alerts
        </p>
      </div>

      {summary.criticalCount > 0 && (
        <div className="mt-3.5 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 flex items-center gap-2.5 py-2.5 px-3.5 flex-shrink-0">
          <span aria-hidden>🚨</span>
          <span className="text-xs text-red-800 dark:text-red-200 flex-1">
            <strong className="font-bold text-destructive">
              {summary.criticalCount} critical stock alert{summary.criticalCount !== 1 ? 's' : ''}.
            </strong>
          </span>
          <button
            type="button"
            className="text-[11px] font-semibold text-destructive border border-red-300 dark:border-red-800 rounded-md px-2.5 py-1 bg-card whitespace-nowrap hover:bg-red-100 dark:hover:bg-red-900/30"
            onClick={() => setTypeFilter('alerts')}
          >
            View Details →
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 py-3.5">
        <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3 shadow-sm after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:rounded-t-lg after:bg-gradient-to-r after:from-primary after:to-accent2">
          <div className="text-[26px] font-bold font-mono leading-none text-accent2">{summary.total}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Total Locations</div>
          <div className="text-[10px] text-muted-foreground mt-1.5">{summary.hubCount} hubs · {summary.terminalCount} terminals</div>
        </div>
        <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3 shadow-sm after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:rounded-t-lg after:bg-destructive">
          <div className="text-[26px] font-bold font-mono leading-none text-destructive">{summary.criticalCount}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Critical Stock</div>
          <div className="text-[10px] text-destructive mt-1.5">Below 1,000L</div>
        </div>
        <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3 shadow-sm after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:rounded-t-lg after:bg-warning">
          <div className="text-[26px] font-bold font-mono leading-none text-warning">{summary.lowCount}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Low Stock</div>
          <div className="text-[10px] text-warning mt-1.5">Below 3,000L</div>
        </div>
        <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3 shadow-sm after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:rounded-t-lg after:bg-success">
          <div className="text-[26px] font-bold font-mono leading-none text-success">{summary.normalCount}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Normal Stock</div>
          <div className="text-[10px] text-success mt-1.5">Above 3,000L</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 items-center pb-3">
        <div className="flex gap-0.5 bg-muted/80 border border-border rounded-lg p-0.5">
          {(
            [
              { value: 'all' as const, label: 'All' },
              { value: 'hub' as const, label: 'Hubs' },
              { value: 'terminal' as const, label: 'Terminals' },
              { value: 'alerts' as const, label: '🚨 Alerts' },
            ] as const
          ).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTypeFilter(value)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                typeFilter === value
                  ? 'bg-card text-foreground border border-border shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              } ${value === 'alerts' ? 'text-destructive' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative ml-auto">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search locations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9 w-[180px] rounded-lg border border-border bg-card shadow-sm text-xs"
          />
        </div>
      </div>

      <DataTable
        columns={columns as import('@tanstack/react-table').ColumnDef<Hub, unknown>[]}
        data={filtered}
        isLoading={isLoading}
        getRowClassName={(row) =>
          getHubOverallLevel(row) === 'critical'
            ? 'bg-destructive/5 [&>td]:!bg-destructive/5 [&>td:first-child]:border-l-2 [&>td:first-child]:border-l-destructive/50'
            : ''
        }
      />
    </>
  )
}
