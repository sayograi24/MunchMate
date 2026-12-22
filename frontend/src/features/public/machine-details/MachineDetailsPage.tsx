import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import axios from 'axios'
import { ChevronRight, FileText, SearchX, Truck } from 'lucide-react'

import { usePageTitle } from '../../../utils/usePageTitle';
import { machineSeo, publicSiteOrigin, resolvePublicUrl } from '../../../config/seo'
import Container from '../../../components/layout/Container'
import Button, { buttonStyles } from '../../../components/ui/Button'
import Reveal from '../../../components/ui/Reveal'
import { getMachineById } from '../../../services/api/machines.api'
import { getImageUrl } from '../../../utils/imageUrl'
import { formatStartingNpr } from '../../../utils/formatPrice'

import type { Machine  } from '../machine-catalog/types/machine.types'

import MachineGallery, { type GalleryImage } from './components/MachineGallery'
import MachineSpecifications from './components/MachineSpecifications'
import MachineEnquiryButton from './components/MachineEnquiryButton'
import { formatSpecLabel, getKeyMachineSpecs, parseMachineSpecs } from './machineSpecs'

const highlights = [
  { icon: FileText, text: 'Request an itemised quotation' },
  { icon: Truck, text: 'Delivery and installation arranged' },
]

// Uses the images list when the API sends it, otherwise falls back to primary_image
function buildGalleryImages(machine: Machine): GalleryImage[] {
  const list = machine.images?.length
    ? [...machine.images].sort((a, b) => {
        const primary =
          Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary))

        return primary || a.display_order - b.display_order
      })
    : machine.primary_image
      ? [
          {
            id: 0,
            image_path: machine.primary_image,
          },
        ]
      : []

  return list.flatMap((image, index) => {
    const url = getImageUrl(image.image_path)

    if (!url) return []

    return [
      {
        id: image.id,
        url,
        alt: `${machine.name}, image ${index + 1}`,
      },
    ]
  })
}

function MachineDetailsPage() {
  const { machineId } = useParams()
  const { state } = useLocation()
  const catalogue = {
    pathname: '/machines',
    search: typeof state?.catalogueSearch === 'string' ? state.catalogueSearch : '',
  }

  const [machine, setMachine] = useState<Machine | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const detailSeo = useMemo(() => {
    if (machine && machine.id === Number(machineId)) {
      const origin = publicSiteOrigin(import.meta.env.VITE_SITE_URL)
      const imageBase = resolvePublicUrl(import.meta.env.VITE_API_BASE_URL, origin) ?? origin
      return machineSeo(machine, imageBase ? new URL(imageBase).origin : undefined)
    }
    return notFound ? null : undefined
  }, [machine, machineId, notFound])
  usePageTitle(notFound ? 'Machine not found' : 'Machine details', detailSeo)

  useEffect(() => {
    let cancelled = false

    async function fetchMachineDetails() {
      const id = Number(machineId)

      if (!Number.isInteger(id) || id <= 0) {
        setError('Invalid machine ID.')
        setNotFound(true)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        setNotFound(false)
        setMachine(null)

        const response = await getMachineById(id)
        if (!cancelled) setMachine(response.machine)
      } catch (err) {
        if (cancelled) return
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError('Machine not found.')
          setNotFound(true)
        } else {
          setError('Unable to load machine details. Please try again.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void fetchMachineDetails()
    return () => {
      cancelled = true
    }
  }, [machineId, retryCount])

  if (loading) {
    return (
      <Container className="py-10">
        <div role="status" aria-label="Loading machine details" className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-xl bg-hover" />
          <div className="space-y-4">
            <div className="h-5 w-24 animate-pulse rounded bg-hover" />
            <div className="h-9 w-3/4 animate-pulse rounded bg-hover" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-hover" />
            <div className="h-40 animate-pulse rounded-xl bg-hover" />
          </div>
        </div>
      </Container>
    )
  }

  if (error || !machine) {
    return (
      <Container className="py-20 text-center">
        <SearchX className="mx-auto h-12 w-12 text-fg-muted" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold">{error || 'Machine not found.'}</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!notFound && <Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>}
          <Link to={catalogue} className={buttonStyles({ variant: 'secondary' })}>Back to machines</Link>
        </div>
      </Container>
    )
  }

  const specRows = parseMachineSpecs(machine.specifications)
  const keySpecs = getKeyMachineSpecs(specRows)

  return (
    <Container className="py-8 sm:py-10">
      
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link to="/" className="hover:text-accent">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li><Link to={catalogue} className="hover:text-accent">Machines</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="font-medium text-fg">{machine.name}</li>
        </ol>
      </nav>

      <div className="mt-6 grid grid-cols-1 items-start gap-x-10 gap-y-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        
        <Reveal delay={60} className="min-w-0 lg:col-start-2">
          <header className="min-w-0">
            <p className="inline-block rounded-full bg-brand-red/10 px-3 py-1 text-xs font-semibold text-accent">
              {machine.category_name}
            </p>

            <h1 className="mt-3 break-words text-3xl font-extrabold tracking-tight sm:text-4xl">
              {machine.name}
            </h1>
            <p className="mt-2 text-fg-muted">Model: {machine.model_number}</p>
          </header>
        </Reveal>


        <div className="min-w-0 lg:sticky lg:top-24 lg:col-start-1 lg:row-start-1 lg:row-span-2">
          
          <Reveal distance={0} duration={400}>
            <MachineGallery key={machine.id} images={buildGalleryImages(machine)} />
          </Reveal>
        </div>

        <Reveal delay={120} className="min-w-0 lg:col-start-2">
          <div className="rounded-xl border border-line bg-card p-5 shadow-sm">
            <p className="text-sm text-fg-muted">Starting price</p>
            <p className="mt-1 text-3xl font-bold text-accent">{formatStartingNpr(machine.price_npr)}</p>
            <p className="mt-1 text-xs text-fg-muted">
              Final pricing depends on configuration and is confirmed in your quotation.
            </p>

            <div className="mt-5">
              <MachineEnquiryButton machineId={machine.id} />
            </div>

            {keySpecs.length > 0 && (
              <section aria-labelledby="key-specs-heading" className="mt-5 border-t border-line pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="key-specs-heading" className="text-sm font-semibold text-fg">Key specifications</h2>
                  <a href="#specs-heading" className="text-sm font-medium text-accent hover:underline">
                    See specifications
                  </a>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {keySpecs.map(([label, value]) => (
                    <div key={label} className="min-w-0 rounded-lg bg-surface-alt px-3 py-2.5">
                      <dt className="text-xs text-fg-muted">{formatSpecLabel(label)}</dt>
                      <dd className="mt-1 break-words text-sm font-medium leading-snug text-fg">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-fg-muted">
              {highlights.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-wrap leading-7 text-fg-muted">
              {machine.description || 'No description available.'}
            </p>
          </div>
        </Reveal>
      </div>

      
      <Reveal>
        <MachineSpecifications key={machine.id} specifications={machine.specifications} rows={specRows} />
      </Reveal>
    </Container>
  )
}

export default MachineDetailsPage;