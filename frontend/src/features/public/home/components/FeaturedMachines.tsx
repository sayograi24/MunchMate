import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Boxes } from 'lucide-react'

import Container from '../../../../components/layout/Container'
import Button, { buttonStyles } from '../../../../components/ui/Button'
import { getMachines } from '../../../../services/api/machines.api'

import type { Machine } from '../../machine-catalog/types/machine.types'
import MachineCard from '../../machine-catalog/components/MachineCard'

type FeaturedMachinesProps = {
  title?: string
  description?: string
  modelNumbers?: readonly string[]
}

function FeaturedMachines({
  title = 'Featured machines',
  description = 'Explore some of our available vending machines',
  modelNumbers,
}: FeaturedMachinesProps) {
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function fetchMachines() {
      try {
        setLoading(true)
        setError(false)
        const response = await getMachines()
        if (!cancelled) {
          setMachines(modelNumbers
            ? modelNumbers.flatMap((model) => response.machines.filter((machine) => machine.model_number === model))
            : response.machines.slice(0, 4))
        }
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchMachines()
    return () => {
      cancelled = true
    }
  }, [retryCount, modelNumbers])

  const cardCount = modelNumbers?.length ?? (loading ? 3 : machines.length)
  const gridClass = `grid gap-6 sm:grid-cols-2 ${cardCount <= 2 ? 'lg:grid-cols-2 mx-auto max-w-4xl' : cardCount === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`

  return (
    <section className="bg-surface py-16">
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl text-accent font-bold tracking-tight">{title}</h2>
            <p className="mt-2 text-fg-muted">
              {description}
            </p>
          </div>

          {/* Desktop only: on phones the button below the cards is used instead */}
          <Link
            to="/machines"
            className="hidden items-center gap-2 text-sm font-semibold text-accent hover:underline sm:inline-flex"
          >
            See all machines
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {loading && (
            <div
              role="status"
              aria-label="Loading featured machines"
              className={gridClass}
            >
              {Array.from({ length: cardCount }, (_, n) => (
                <div key={n} className="h-72 animate-pulse rounded-xl bg-hover" />
              ))}
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-500/30 dark:bg-red-500/10">
              <p className="font-medium text-red-700 dark:text-red-400">
                Unable to load featured machines.
              </p>
              <p className="mt-2 text-sm text-fg-muted">
                Try again or open the catalogue.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <Button size="sm" variant="secondary" onClick={() => setRetryCount((count) => count + 1)}>
                  Try again
                </Button>
                <Link to="/machines" className="text-sm font-semibold text-accent hover:underline">
                  Browse catalogue
                </Link>
              </div>
            </div>
          )}

          {!loading && !error && machines.length > 0 && (
            <div className={gridClass}>
              {machines.map((machine) => (
                <MachineCard key={machine.id} machine={machine} showFullPhoto />
              ))}
            </div>
          )}

          {!loading && !error && machines.length === 0 && (
            <div className="rounded-xl border border-dashed border-line bg-surface-alt px-6 py-14 text-center">
              <Boxes className="mx-auto h-10 w-10 text-fg-muted" aria-hidden="true" />
              <p className="mt-4 font-medium text-fg">No machines available yet</p>
              <p className="mt-1 text-sm text-fg-muted">Please check back soon.</p>
            </div>
          )}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <Link to="/machines" className={buttonStyles({ variant: 'secondary' })}>
            Browse all machines
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </section>
  )
}

export default FeaturedMachines
