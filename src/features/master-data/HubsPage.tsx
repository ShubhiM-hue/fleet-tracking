import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { api } from '@/api/client'
import { QK } from '@/lib/queryKeys'
import type { Hub } from '@/types'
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
import { HubForm } from './HubForm'

const columnHelper = createColumnHelper<Hub>()

export function HubsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingHub, setEditingHub] = useState<Hub | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Hub | null>(null)

  const { data: hubs = [], isLoading } = useQuery({
    queryKey: QK.hubs,
    queryFn: () => api.get<Hub[]>('/hubs'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/hubs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QK.hubs })
      setDeleteTarget(null)
      toast.success('Hub deleted')
    },
    onError: (err: Error) => toast.error(err.message ?? 'Failed to delete hub. Please try again.'),
  })

  const filtered = useMemo(() => {
    if (!searchDebounced) return hubs
    const q = searchDebounced.toLowerCase()
    return hubs.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q)
    )
  }, [hubs, searchDebounced])

  useEffect(() => {
    const id = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(id)
  }, [search])

  const columns = [
    columnHelper.accessor('name', { header: 'Name' }),
    columnHelper.accessor('type', {
      header: 'Type',
      cell: (c) => (
        <span
          className={
            c.getValue() === 'hub'
              ? 'inline-flex items-center py-0.5 px-2 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20'
              : 'inline-flex items-center py-0.5 px-2 rounded-md text-xs font-medium bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
          }
        >
          {c.getValue() === 'hub' ? 'Hub' : 'Terminal'}
        </span>
      ),
    }),
    columnHelper.accessor('address', { header: 'Address' }),
    columnHelper.accessor((r) => r.inventory.diesel ?? 0, {
      id: 'diesel',
      header: 'Diesel',
      cell: (c) => c.getValue().toLocaleString(),
    }),
    columnHelper.accessor((r) => r.inventory.petrol ?? 0, {
      id: 'petrol',
      header: 'Petrol',
      cell: (c) => c.getValue().toLocaleString(),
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
              setEditingHub(row.original)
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
        title="Hubs & Terminals"
        description="Manage distribution hubs and terminals"
        meta={`${filtered.length} location${filtered.length !== 1 ? 's' : ''}`}
        action={
          <Button
            onClick={() => {
              setEditingHub(null)
              setSheetOpen(true)
            }}
            className="btn-gradient"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Hub
          </Button>
        }
      />
      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            placeholder="Search by name or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={() => setSearchDebounced(search)}
            className="pl-9 rounded-lg border-border bg-background"
          />
        </div>
      </div>
      <DataTable columns={columns as import('@tanstack/react-table').ColumnDef<Hub, unknown>[]} data={filtered} isLoading={isLoading} />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editingHub ? 'Edit Hub' : 'Add Hub'}</SheetTitle>
          </SheetHeader>
          <HubForm
            hub={editingHub}
            onSuccess={() => {
              setSheetOpen(false)
              setEditingHub(null)
            }}
          />
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete hub?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {deleteTarget?.name}. This action cannot be undone.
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
