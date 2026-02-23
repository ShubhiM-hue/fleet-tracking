import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Vehicle } from '@/types'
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
import { VehicleForm } from './VehicleForm'
import emptyVehicles from '@/assets/empty-vehicles.svg'

const columnHelper = createColumnHelper<Vehicle>()

export function VehiclesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null)

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: QK.vehicles,
    queryFn: () => api.get<Vehicle[]>('/vehicles'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/vehicles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.vehicles })
      setDeleteTarget(null)
      toast.success('Vehicle deleted')
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to delete vehicle. Please try again.'),
  })

  useEffect(() => {
    const id = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(id)
  }, [search])

  const filtered = useMemo(() => {
    if (!searchDebounced) return vehicles
    const q = searchDebounced.toLowerCase()
    return vehicles.filter(
      (v) =>
        v.registration.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q)
    )
  }, [vehicles, searchDebounced])

  const columns = [
    columnHelper.accessor('registration', { header: 'Registration' }),
    columnHelper.accessor('type', { header: 'Type' }),
    columnHelper.accessor('capacity', {
      header: 'Capacity',
      cell: (c) => `${c.getValue().toLocaleString()}L`,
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
              setEditingVehicle(row.original)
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
        title="Vehicles"
        description="Manage fleet vehicles"
        meta={`${filtered.length} vehicle${filtered.length !== 1 ? 's' : ''}`}
        action={
          <Button onClick={() => { setEditingVehicle(null); setSheetOpen(true) }} className="btn-gradient">
            <Plus className="mr-2 h-4 w-4" />
            Add Vehicle
          </Button>
        }
      />
      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            placeholder="Search by registration or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-lg border-border bg-background"
          />
        </div>
      </div>
      <DataTable columns={columns as import('@tanstack/react-table').ColumnDef<Vehicle, unknown>[]} data={filtered} isLoading={isLoading} emptyState={{ image: emptyVehicles, title: 'No vehicles' }} />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</SheetTitle>
          </SheetHeader>
          <VehicleForm
            vehicle={editingVehicle}
            onSuccess={() => { setSheetOpen(false); setEditingVehicle(null) }}
          />
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete vehicle?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {deleteTarget?.registration}.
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
