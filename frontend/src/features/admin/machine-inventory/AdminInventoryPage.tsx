import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Boxes, RefreshCw, SearchX } from 'lucide-react'

import Button from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Skeleton from '../../../components/ui/Skeleton'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { usePageTitle } from '../../../utils/usePageTitle';

import {
  getWarehouses,
  getInventory,
  getInventorySummary,
} from '../../../services/api/inventory.api'
import { getAdminMachines } from '../../../services/api/machines.api'
import type { AdminMachine } from '../../public/machine-catalog/types/machine.types'

import type {
  Warehouse,
  InventoryMachine,
  InventorySummaryItem, 
} from './types/inventory.types'

import { inventoryFilters, type InventoryStatusFilter } from './components/inventoryStatus'

import InventorySummary from './components/InventorySummary'
import InventoryFilters from './components/InventoryFilters'
import AddInventoryMachineForm from './components/AddInventoryMachineForm'
import InventoryTable from './components/InventoryTable'
import WarehouseSection from './components/WarehouseSection'

export default function AdminInventoryPage() {
  usePageTitle("Inventory");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [inventory, setInventory] = useState<InventoryMachine[]>([]);
  const [summary, setSummary] = useState<InventorySummaryItem[]>([])
  const [machines, setMachines] = useState<AdminMachine[]>([])

  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<InventoryStatusFilter>('all')

  const loadInventoryData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [warehouseResponse, inventoryResponse, summaryResponse, machinesResponse] =
        await Promise.all([
          getWarehouses(),
          getInventory(),
          getInventorySummary(),
          getAdminMachines(),
        ])

      setWarehouses(warehouseResponse.warehouses)
      setInventory(inventoryResponse.inventory)
      setSummary(summaryResponse.summary)
      setMachines(machinesResponse.machines)
      setHasLoaded(true)
    } catch {
      setError('Unable to load inventory data. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    return scheduleLoad(loadInventoryData)
  }, [loadInventoryData])

  // Search first, so the status chip counts follow the search box
  const searchedInventory = useMemo(() => {
    const term = search.toLowerCase().trim()

    if (!term) return inventory

    return inventory.filter(
      (machine) =>
        machine.serial_number.toLowerCase().includes(term) ||
        machine.machine_model_name.toLowerCase().includes(term) ||
        machine.warehouse_name.toLowerCase().includes(term)
    )
  }, [inventory, search])

  const filteredInventory = useMemo(
    () =>
      status === 'all'
        ? searchedInventory
        : searchedInventory.filter((machine) => machine.status === status),
    [searchedInventory, status]
  )

  const counts = useMemo(
    () =>
      Object.fromEntries(
        inventoryFilters.map((filter) => [
          filter,
          filter === 'all'
            ? searchedInventory.length
            : searchedInventory.filter((machine) => machine.status === filter).length,
        ])
      ) as Record<InventoryStatusFilter, number>,
    [searchedInventory]
  )

  function clearFilters() {
    setSearch('')
    setStatus('all')
  }

  function handleMachineAdded() {
    // Refresh inventory and summary because registering a machine changes stock counts.
    void loadInventoryData()
  }

  function handleWarehouseCreated(createdWarehouse: Warehouse) {
    setWarehouses((prev) => [...prev, createdWarehouse])
  }

  // First load only. A refresh keeps everything on screen.
  const initialLoading = loading && !hasLoaded
  const showSkeleton = useDelayedVisible(initialLoading)
  const failedToLoad = !loading && Boolean(error) && !hasLoaded

  return (
    <div>
      {/* Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Inventory</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Manage physical machines and monitor warehouse stock.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={() => void loadInventoryData()}
          disabled={loading}
          className="w-fit"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {initialLoading && (
          <div role="status" aria-label="Loading inventory" className="min-h-[36rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <Skeleton className="h-52 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {failedToLoad && (
          <ErrorMessage
            title="Unable to load inventory"
            message={error}
            onRetry={() => void loadInventoryData()}
          />
        )}

        {hasLoaded && (
          <>
            {error && (
              <ErrorMessage
                title="Unable to refresh inventory"
                message={error}
                onRetry={() => void loadInventoryData()}
              />
            )}

            <InventorySummary summary={summary} />

            <WarehouseSection warehouses={warehouses} onCreated={handleWarehouseCreated} />

            {/* Register physical machine */}
            {warehouses.some((warehouse) => warehouse.is_active === 1) && (
              <AddInventoryMachineForm
                machines={machines}
                onAdded={handleMachineAdded}
                defaultOpen={inventory.length === 0}
              />
            )}

            {inventory.length === 0 ? (
              <EmptyState
                as="h2"
                icon={<Boxes className="h-7 w-7" aria-hidden="true" />}
                title="No machines in inventory"
                message={
                  warehouses.some((warehouse) => warehouse.is_active === 1)
                    ? 'Register your first machine using the form above.'
                    : 'Create and activate a warehouse, then register your machines.'
                }
              />
            ) : (
              <>
                <InventoryFilters
                  search={search}
                  status={status}
                  counts={counts}
                  onSearchChange={setSearch}
                  onStatusChange={setStatus}
                  onClear={clearFilters}
                />

                <p className="text-sm text-fg-muted" aria-live="polite">
                  Showing <span className="font-semibold text-fg">{filteredInventory.length}</span> of{' '}
                  {inventory.length} machines
                </p>

                {filteredInventory.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No machines found"
                    message="Try a different search word or status."
                    action={
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <InventoryTable inventory={filteredInventory} />
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
