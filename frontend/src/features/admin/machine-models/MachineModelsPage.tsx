import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Boxes, CheckCircle2, EyeOff, Plus, RefreshCw, SearchX } from 'lucide-react'
import ConfirmDialog from '../../../components/ui/ConfirmDialog'
import SummaryCard from '../../../components/ui/SummaryCard'
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../../utils/getApiErrorMessage";
import Button from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Skeleton from '../../../components/ui/Skeleton'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getAdminMachines, getMachineCategories, updateMachineStatus, } from '../../../services/api/machines.api'
import { usePageTitle } from '../../../utils/usePageTitle';

import type { AdminMachine, MachineCategory } from '../../public/machine-catalog/types/machine.types'

import MachineModelFilters from './components/MachineModelFilters'
import MachineModelsTable from './components/MachineModelsTable'

function MachineModelsPage() {
  usePageTitle("Machine models");
  const navigate = useNavigate();
  
  const [machines, setMachines] = useState<AdminMachine[]>([])
  const [categories, setCategories] = useState<MachineCategory[]>([])

  const [selectedMachine, setSelectedMachine] = useState<AdminMachine | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusActionError, setStatusActionError] = useState("");
    
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const [machineResponse, categoryResponse] = await Promise.all([
        getAdminMachines(),
        getMachineCategories(),
      ])

      setMachines(machineResponse.machines)
      setCategories(categoryResponse.categories)
    } catch {
      setError('Failed to load machine models. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    return scheduleLoad(loadData)
  }, [loadData])

  const filteredMachines = useMemo(() => {
    return machines.filter((machine) => {
      const searchTerm = search.trim().toLowerCase()

      const matchesSearch =
        !searchTerm ||
        machine.name.toLowerCase().includes(searchTerm) ||
        machine.model_number.toLowerCase().includes(searchTerm)

      const matchesCategory = !categoryId || machine.category_id === Number(categoryId)

      const matchesStatus =
        !status ||
        (status === 'active' && machine.is_active === 1) ||
        (status === 'inactive' && machine.is_active === 0)

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [machines, search, categoryId, status])

  const totalCount = machines.length
  const activeCount = machines.filter((machine) => machine.is_active === 1).length
  const inactiveCount = totalCount - activeCount

  function clearFilters() {
    setSearch('')
    setCategoryId('')
    setStatus('')
  }

    function handleEdit(machine: AdminMachine) {
        navigate(`/admin/machines/${machine.id}/edit`);
    }

    function handleToggleStatus(machine: AdminMachine) {
        setStatusActionError("");
        setSelectedMachine(machine);
    }

    function handleAdd() {
        navigate("/admin/machines/new");
    }

  // First load only. A refresh keeps the table on screen.
  const initialLoading = isLoading && totalCount === 0
  const showSkeleton = useDelayedVisible(initialLoading)
  const failedToLoad = !isLoading && Boolean(error) && totalCount === 0

  async function confirmStatusChange() {
    if (!selectedMachine) return;

    const nextStatus = selectedMachine.is_active !== 1;

    setIsUpdatingStatus(true);
    setStatusActionError("");

    try {
        await updateMachineStatus(selectedMachine.id, nextStatus);

        setMachines((current) =>
        current.map((machine) =>
            machine.id === selectedMachine.id
            ? {
                ...machine,
                is_active: nextStatus ? 1 : 0,
                }
            : machine,
        ),
        );

        setSelectedMachine(null);
    } catch (error) {
        setStatusActionError(
        getApiErrorMessage(
            error,
            "Failed to update machine status. Please try again.",
        ),
        );
    } finally {
        setIsUpdatingStatus(false);
    }
    }

  return (
    <div>
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Machine models</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Manage the vending machine models available in your catalogue.
          </p>
        </div>

        <Button onClick={handleAdd} className="w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add machine model
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {initialLoading && (
          <div role="status" aria-label="Loading machine models" className="min-h-[32rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[0, 1, 2].map((n) => (
                    <Skeleton key={n} className="h-24 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {failedToLoad && (
          <ErrorMessage
            title="Unable to load machine models"
            message={error}
            onRetry={() => void loadData()}
          />
        )}

        {!initialLoading && !failedToLoad && (
          <>
            {error && (
              <ErrorMessage
                title="Unable to refresh"
                message={error}
                onRetry={() => void loadData()}
              />
            )}

            <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
                <SummaryCard label="Total models" value={totalCount} icon={Boxes} />
                <SummaryCard
                    label="Active"
                    value={activeCount}
                    icon={CheckCircle2}
                    tone="success"
                    active={status === 'active'}
                    onClick={() => setStatus(status === 'active' ? '' : 'active')}
                />
                <SummaryCard
                    label="Inactive"
                    value={inactiveCount}
                    icon={EyeOff}
                    tone="muted"
                    active={status === 'inactive'}
                    onClick={() => setStatus(status === 'inactive' ? '' : 'inactive')}
                />
            </section>

            {totalCount === 0 ? (
              <EmptyState
                as="h2"
                icon={<Boxes className="h-7 w-7" aria-hidden="true" />}
                title="No machine models yet"
                message="Add your first machine model to start building the catalogue."
                action={
                  <Button onClick={handleAdd}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add machine model
                  </Button>
                }
              />
            ) : (
              <>
                <MachineModelFilters
                  search={search}
                  categoryId={categoryId}
                  status={status}
                  categories={categories}
                  onSearchChange={setSearch}
                  onCategoryChange={setCategoryId}
                  onStatusChange={setStatus}
                  onClear={clearFilters}
                />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-fg-muted" aria-live="polite">
                    Showing{' '}
                    <span className="font-semibold text-fg">{filteredMachines.length}</span> of{' '}
                    {totalCount} models
                  </p>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void loadData()}
                    disabled={isLoading}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Refresh
                  </Button>
                </div>

                {filteredMachines.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No machine models found"
                    message="Try a different search word, category or status."
                    action={
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <MachineModelsTable
                    machines={filteredMachines}
                    onEdit={handleEdit}
                    onToggleStatus={handleToggleStatus}
                  />
                )}
              </>
            )}
          </>
        )}
        
        <ConfirmDialog
            open={selectedMachine !== null}
            tone={selectedMachine?.is_active === 1 ? 'danger' : 'primary'}
            title={
                selectedMachine?.is_active === 1
                ? 'Deactivate machine model?'
                : 'Activate machine model?'
            }
            description={
                selectedMachine
                ? selectedMachine.is_active === 1
                    ? `${selectedMachine.name} will no longer appear in the public machine catalogue. You can activate it again later.`
                    : `${selectedMachine.name} will become visible in the public machine catalogue again.`
                : ''
            }
            confirmLabel={selectedMachine?.is_active === 1 ? 'Deactivate' : 'Activate'}
            loadingLabel="Updating..."
            loading={isUpdatingStatus}
            error={statusActionError || null}
            onConfirm={() => void confirmStatusChange()}
            onCancel={() => setSelectedMachine(null)}
        />
      </div>
    </div>
  )
}

export default MachineModelsPage;
