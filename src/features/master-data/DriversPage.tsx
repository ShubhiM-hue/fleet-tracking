import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Driver } from '@/types'
import { PageHeader } from '@/components/PageHeader'
import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { DriverForm } from './DriverForm'
import { DriverStatusBadge } from '@/components/StatusBadge'
import emptyDrivers from '@/assets/empty-drivers.svg'

const columnHelper = createColumnHelper<Driver>()

export function DriversPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null)

  const { data: drivers = [], isLoading } = useQuery({
    queryKey: QK.drivers,
    queryFn: () => api.get<Driver[]>('/drivers'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/drivers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.drivers })
      setDeleteTarget(null)
      toast.success('Driver deleted')
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to delete driver. Please try again.'),
  })

  useEffect(() => {
    const id = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(id)
  }, [search])

  const filtered = useMemo(() => {
    if (!searchDebounced) return drivers
    const q = searchDebounced.toLowerCase()
    return drivers.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.license.toLowerCase().includes(q) ||
        d.phone.includes(q)
    )
  }, [drivers, searchDebounced])

  const columns = [
    columnHelper.accessor('name', { header: 'Name' }),
    columnHelper.accessor('license', { header: 'License' }),
    columnHelper.accessor('phone', { header: 'Phone' }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (c) => <DriverStatusBadge status={c.getValue()} />,
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => {
              setEditingDriver(row.original)
              setSheetOpen(true)
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => setDeleteTarget(row.original)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    }),
  ]

  return (
    <>
      <PageHeader
        title="Drivers"
        description="Manage drivers"
        meta={`${filtered.length} driver${filtered.length !== 1 ? 's' : ''}`}
        action={
          <Button onClick={() => { setEditingDriver(null); setSheetOpen(true) }} className="btn-gradient">
            <Plus className="mr-2 h-4 w-4" />
            Add Driver
          </Button>
        }
      />
      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            placeholder="Search by name, license or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-lg border-border bg-background"
          />
        </div>
      </div>
      <DataTable columns={columns as import('@tanstack/react-table').ColumnDef<Driver, unknown>[]} data={filtered} isLoading={isLoading} emptyState={{ image: emptyDrivers, title: 'No drivers found' }} />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editingDriver ? 'Edit Driver' : 'Add Driver'}</SheetTitle>
          </SheetHeader>
          <DriverForm
            driver={editingDriver}
            onSuccess={() => { setSheetOpen(false); setEditingDriver(null) }}
          />
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete driver?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {deleteTarget?.name}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
