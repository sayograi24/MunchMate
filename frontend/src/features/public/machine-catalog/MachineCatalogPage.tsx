import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'

import { usePageTitle } from '../../../utils/usePageTitle';
import Container from '../../../components/layout/Container'
import Button, { buttonStyles } from '../../../components/ui/Button'
import Reveal from '../../../components/ui/Reveal'
import { Boxes } from 'lucide-react'
import PageHeader from '../../../components/layout/PageHeader'
import { getMachineCategories, getMachines } from '../../../services/api/machines.api'

import type { Machine, MachineCategory } from './types/machine.types'

import MachineSearch from './components/MachineSearch'
import MachineFilters from './components/MachineFilters'
import MachineGrid from './components/MachineGrid'

function MachineCatalogPage() {
  usePageTitle("Vending machine catalogue");
  const [machines, setMachines] = useState<Machine[]>([])
  const [categories, setCategories] = useState<MachineCategory[]>([])

  const { search: catalogueSearch } = useLocation()
  const [filters, setFilters] = useSearchParams()
  const search = filters.get('q') ?? ''
  const category = filters.get('category')
  const selectedCategory = category && categories.some(({ id }) => String(id) === category) ? category : 'all'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadCatalogue() {
      try {
        setLoading(true)
        setError(null)

        const [machineData, categoryData] = await Promise.all([
          getMachines(),
          getMachineCategories(),
        ])

        if (cancelled) return

        setMachines(machineData.machines)
        setCategories(categoryData.categories)
      } catch {
        if (!cancelled) setError('Unable to load machines. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadCatalogue()

    return () => {
      cancelled = true
    }
  }, [retryCount])

  const filteredMachines = useMemo(() => {
    const searchTerm = search.trim().toLowerCase()

    return machines.filter((machine) => {
      const matchesSearch =
        machine.name.toLowerCase().includes(searchTerm) ||
        machine.model_number.toLowerCase().includes(searchTerm) ||
        machine.category_name.toLowerCase().includes(searchTerm)

      const matchesCategory =
        selectedCategory === 'all' || machine.category_id.toString() === selectedCategory

      return matchesSearch && matchesCategory
    })
  }, [machines, search, selectedCategory])

  function updateFilters(searchValue: string, categoryValue: string) {
    const next = new URLSearchParams(filters)
    if (searchValue) next.set('q', searchValue)
    else next.delete('q')
    if (categoryValue !== 'all') next.set('category', categoryValue)
    else next.delete('category')
    setFilters(next, { replace: true, preventScrollReset: true })
  }

  const hasFilters = search.trim() !== '' || selectedCategory !== 'all'
  const resetFilters = () => updateFilters('', 'all')

  return (
    <>
      
      <Reveal distance={0} duration={400}>
        <PageHeader
          align="left"
          icon={Boxes}
          title={<>Vending machine <span className="text-accent">catalogue</span></>}
          description="Explore our vending machines and find the right model for your business."
        />
      </Reveal>

      <Container className="py-8 sm:py-10">
        
        <Reveal delay={60} className="mb-6">
          {/* Compact toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <MachineSearch value={search} onChange={(value) => updateFilters(value, selectedCategory)} />
            <MachineFilters
              categories={categories}
              value={selectedCategory}
              onChange={(value) => updateFilters(search, value)}
            />

            {!loading && !error && (
              <div className="flex flex-wrap items-center justify-between gap-3 sm:ml-auto sm:justify-end">
                <p className="text-sm text-fg-muted" role="status">
                  Showing {filteredMachines.length} of {machines.length}
                </p>
                {hasFilters && filteredMachines.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>
                )}
              </div>
            )}
          </div>
        </Reveal>

        <Reveal delay={120}>
          {loading ? (
            <div
              role="status"
              aria-label="Loading machines"
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-96 animate-pulse rounded-xl bg-hover" />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-500/30 dark:bg-red-500/10"
            >
              <p className="font-medium text-red-700 dark:text-red-400">{error}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>
                <Link to="/contact" className={buttonStyles({ variant: 'secondary' })}>Contact Grab24</Link>
              </div>
            </div>
          ) : (
            <MachineGrid machines={filteredMachines} onReset={hasFilters ? resetFilters : undefined} catalogueSearch={catalogueSearch} />
          )}
        </Reveal>
      </Container>
    </>
  )
}

export default MachineCatalogPage;