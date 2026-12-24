import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  EyeOff,
  Pencil,
  Plus,
  Search,
  SearchX,
  Tags,
  X,
  type LucideIcon,
} from 'lucide-react'

import Button from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import FilterChips from '../../../components/ui/FilterChips'
import Input from '../../../components/ui/Input'
import Skeleton from '../../../components/ui/Skeleton'
import StatusBadge from '../../../components/ui/StatusBadge'
import Textarea from '../../../components/ui/Textarea'
import { fieldClass } from '../../../components/ui/fieldStyles'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { usePageTitle } from '../../../utils/usePageTitle';

import {
  createMachineCategory,
  getAdminMachineCategories,
  updateMachineCategory,
  updateMachineCategoryStatus,
} from '../../../services/api/machines.api'

import type { MachineCategory } from '../../public/machine-catalog/types/machine.types'

import { getApiErrorMessage } from '../../../utils/getApiErrorMessage'

type CategoryFilter = 'all' | 'active' | 'inactive'

interface CategoryFormValues {
  name: string
  description: string
}

const emptyForm: CategoryFormValues = {
  name: '',
  description: '',
}

const filterLabels: Record<CategoryFilter, string> = {
  all: 'All',
  active: 'Active',
  inactive: 'Inactive',
}

const filters = Object.keys(filterLabels) as CategoryFilter[]

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: number
  icon: LucideIcon
  tone?: 'default' | 'success' | 'muted'
}) {
  const iconTile =
    tone === 'success'
      ? 'bg-success-bg text-success'
      : tone === 'muted'
        ? 'bg-hover text-fg-muted'
        : 'bg-brand-red/10 text-accent'

  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-card p-5 shadow-sm">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${iconTile}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm text-fg-muted">{label}</p>
        <p className="text-2xl font-extrabold tabular-nums text-fg">{value}</p>
      </div>
    </div>
  )
}

function MachineCategoriesPage() {
  usePageTitle("Machine categories");
  const [categories, setCategories] = useState<MachineCategory[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<CategoryFilter>('all')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<MachineCategory | null>(null)

  const [formValues, setFormValues] = useState<CategoryFormValues>(emptyForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [updatingCategoryId, setUpdatingCategoryId] = useState<number | null>(null)

  async function loadCategories() {
    try {
      setPageError('')
      const response = await getAdminMachineCategories()
      setCategories(response.categories)
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Failed to load machine categories.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    return scheduleLoad(loadCategories)
  }, [])

  // While the dialog is open, the page behind it does not scroll
  useEffect(() => {
    if (!isFormOpen) return

    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isFormOpen])

  const searchedCategories = useMemo(() => {
    const term = search.toLowerCase()

    return categories.filter(
      (category) =>
        category.name.toLowerCase().includes(term) ||
        (category.description ?? '').toLowerCase().includes(term)
    )
  }, [categories, search])

  const filteredCategories = useMemo(
    () =>
      searchedCategories.filter(
        (category) =>
          filter === 'all' ||
          (filter === 'active' && category.is_active === 1) ||
          (filter === 'inactive' && category.is_active === 0)
      ),
    [searchedCategories, filter]
  )

  const activeCount = categories.filter((category) => category.is_active === 1).length
  const inactiveCount = categories.length - activeCount

  // Chip counts follow the search box
  const chipCounts: Record<CategoryFilter, number> = {
    all: searchedCategories.length,
    active: searchedCategories.filter((category) => category.is_active === 1).length,
    inactive: searchedCategories.filter((category) => category.is_active === 0).length,
  }

  function clearFilters() {
    setSearch('')
    setFilter('all')
  }

  function retryLoad() {
    setIsLoading(true)
    void loadCategories()
  }

  function openCreateForm() {
    setEditingCategory(null)
    setFormValues(emptyForm)
    setFormError('')
    setIsFormOpen(true)
  }

  function openEditForm(category: MachineCategory) {
    setEditingCategory(category)
    setFormValues({
      name: category.name,
      description: category.description ?? '',
    })
    setFormError('')
    setIsFormOpen(true)
  }

  function closeForm() {
    if (isSaving) return

    setIsFormOpen(false)
    setEditingCategory(null)
    setFormValues(emptyForm)
    setFormError('')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = formValues.name.trim()
    const description = formValues.description.trim()

    if (name.length < 2) {
      setFormError('Category name must contain at least 2 characters.')
      return
    }

    if (name.length > 100) {
      setFormError('Category name cannot exceed 100 characters.')
      return
    }

    if (description.length > 500) {
      setFormError('Description cannot exceed 500 characters.')
      return
    }

    setIsSaving(true)
    setFormError('')

    try {
      const payload = {
        name,
        description: description || null,
      }

      if (editingCategory) {
        await updateMachineCategory(editingCategory.id, payload)
      } else {
        await createMachineCategory(payload)
      }

      await loadCategories()
      setIsFormOpen(false)
      setEditingCategory(null)
      setFormValues(emptyForm)
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Failed to save category.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleToggleStatus(category: MachineCategory) {
    const nextStatus = category.is_active !== 1

    const action = nextStatus ? 'activate' : 'deactivate'

    const confirmed = window.confirm(`Are you sure you want to ${action} "${category.name}"?`)

    if (!confirmed) return

    setUpdatingCategoryId(category.id)
    setPageError('')

    try {
      await updateMachineCategoryStatus(category.id, nextStatus)

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? { ...item, is_active: nextStatus ? 1 : 0 } : item
        )
      )
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Failed to update category status.'))
    } finally {
      setUpdatingCategoryId(null)
    }
  }

  const showSkeleton = useDelayedVisible(isLoading)
  const failedToLoad = !isLoading && Boolean(pageError) && categories.length === 0

  function renderActions(category: MachineCategory) {
    const isActive = category.is_active === 1
    const busy = updatingCategoryId === category.id

    return (
      <>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => openEditForm(category)}
          aria-label={`Edit ${category.name}`}
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit
        </Button>

        <Button
          variant={isActive ? 'danger' : 'secondary'}
          size="sm"
          loading={busy}
          disabled={busy}
          onClick={() => handleToggleStatus(category)}
          aria-label={`${isActive ? 'Deactivate' : 'Activate'} ${category.name}`}
        >
          {isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </>
    )
  }

  return (
    <div>
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Machine categories</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Organize your vending machine models into categories.
          </p>
        </div>

        <Button onClick={openCreateForm} className="w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add category
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {isLoading && (
          <div role="status" aria-label="Loading categories" className="min-h-[28rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[0, 1, 2].map((n) => (
                    <Skeleton key={n} className="h-24 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {failedToLoad && (
          <ErrorMessage
            title="Unable to load categories"
            message={pageError}
            onRetry={retryLoad}
          />
        )}

        {!isLoading && !failedToLoad && (
          <>
            {pageError && <ErrorMessage title="Something went wrong" message={pageError} />}

            <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
              <SummaryCard label="Total categories" value={categories.length} icon={Tags} />
              <SummaryCard label="Active" value={activeCount} icon={CheckCircle2} tone="success" />
              <SummaryCard label="Inactive" value={inactiveCount} icon={EyeOff} tone="muted" />
            </section>

            {categories.length === 0 ? (
              <EmptyState
                as="h2"
                icon={<Tags className="h-7 w-7" aria-hidden="true" />}
                title="No categories yet"
                message="Create your first machine category to start organising your models."
                action={
                  <Button onClick={openCreateForm}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add category
                  </Button>
                }
              />
            ) : (
              <>
                {/* Search and filters */}
                <div
                  role="search"
                  className="flex flex-col gap-3 rounded-xl border border-line bg-card p-3 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="relative sm:max-w-sm sm:flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search categories"
                      aria-label="Search categories"
                      className={`${fieldClass(false)} pl-9`}
                    />
                  </div>

                  <FilterChips
                    label="Filter categories by status"
                    options={filters}
                    labels={filterLabels}
                    counts={chipCounts}
                    value={filter}
                    onChange={setFilter}
                  />
                </div>

                <p className="text-sm text-fg-muted" aria-live="polite">
                  Showing <span className="font-semibold text-fg">{filteredCategories.length}</span> of{' '}
                  {categories.length} categories
                </p>

                {filteredCategories.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No categories found"
                    message="Try a different search word or status."
                    action={
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <>
                    {/* Phones: cards */}
                    <ul className="space-y-3 md:hidden">
                      {filteredCategories.map((category) => {
                        const isActive = category.is_active === 1

                        return (
                          <li
                            key={category.id}
                            className="rounded-xl border border-line bg-card p-4 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-semibold text-fg">{category.name}</p>
                                <p className="mt-1 text-sm text-fg-muted">
                                  {category.description || 'No description'}
                                </p>
                              </div>
                              <StatusBadge tone={isActive ? 'success' : 'neutral'}>
                                {isActive ? 'Active' : 'Inactive'}
                              </StatusBadge>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                              {renderActions(category)}
                            </div>
                          </li>
                        )
                      })}
                    </ul>

                    {/* Tablet and desktop: table */}
                    <div className="hidden overflow-hidden rounded-xl border border-line bg-card shadow-sm md:block">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-line bg-surface-alt text-xs text-fg-muted">
                            <tr>
                              <th scope="col" className="px-5 py-3 font-semibold">Category</th>
                              <th scope="col" className="px-5 py-3 font-semibold">Description</th>
                              <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                              <th scope="col" className="px-5 py-3 text-right font-semibold">
                                <span className="sr-only">Actions</span>
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-line">
                            {filteredCategories.map((category) => {
                              const isActive = category.is_active === 1

                              return (
                                <tr key={category.id} className="transition-colors hover:bg-hover/60">
                                  <td className="px-5 py-3 font-semibold text-fg">{category.name}</td>
                                  <td className="max-w-sm px-5 py-3 text-fg-muted">
                                    <span className="line-clamp-2">{category.description || '—'}</span>
                                  </td>
                                  <td className="px-5 py-3">
                                    <StatusBadge tone={isActive ? 'success' : 'neutral'}>
                                      {isActive ? 'Active' : 'Inactive'}
                                    </StatusBadge>
                                  </td>
                                  <td className="px-5 py-3">
                                    <div className="flex justify-end gap-2">{renderActions(category)}</div>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Create / Edit dialog */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <div className="flex min-h-full items-center justify-center">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="category-form-title"
              onKeyDown={(event) => {
                if (event.key === 'Escape') closeForm()
              }}
              className="w-full max-w-lg rounded-2xl border border-line bg-card p-5 shadow-xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                    <Tags className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="category-form-title" className="text-xl font-bold text-fg">
                      {editingCategory ? 'Edit category' : 'Create category'}
                    </h2>
                    <p className="mt-1 text-sm text-fg-muted">
                      {editingCategory
                        ? 'Update the category information.'
                        : 'Add a new category for your vending machines.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  aria-label="Close"
                  className="rounded-md p-1.5 text-fg-muted transition-colors hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-brand-red disabled:opacity-50"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Input
                  label="Category name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoFocus
                  value={formValues.name}
                  onChange={(event) =>
                    setFormValues((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="e.g. Beverage machines"
                />

                <Textarea
                  label="Description"
                  rows={4}
                  maxLength={500}
                  showCount
                  value={formValues.description}
                  onChange={(event) =>
                    setFormValues((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Describe the category (optional)"
                />

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                  <Button type="button" variant="secondary" disabled={isSaving} onClick={closeForm}>
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    loading={isSaving}
                    loadingText="Saving..."
                  >
                    {editingCategory ? 'Save changes' : 'Create category'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MachineCategoriesPage;
