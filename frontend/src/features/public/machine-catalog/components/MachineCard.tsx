import { useState } from 'react'
import { ArrowRight, Package } from 'lucide-react'
import { Link } from 'react-router-dom'

import { formatStartingNpr } from '../../../../utils/formatPrice'
import { getImageUrl } from '../../../../utils/imageUrl'
import { getMachinePhotoClip } from './machinePhotoFrame'

import type { Machine } from '../types/machine.types'

interface MachineCardProps {
  machine: Machine
  catalogueSearch?: string
  showFullPhoto?: boolean
}

function MachineCard({ machine, catalogueSearch, showFullPhoto = false }: MachineCardProps) {
  const imageUrl = getImageUrl(machine.primary_image)
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const clipPath = imageUrl && !showFullPhoto ? getMachinePhotoClip(imageUrl) : undefined

  return (
    <Link
      to={`/machines/${machine.id}`}
      state={catalogueSearch ? { catalogueSearch } : undefined}
      aria-label={`View details for ${machine.name}`}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-card text-fg transition-all motion-safe:hover:-translate-y-1 hover:border-brand-red/40 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red"
    >
      <article className="flex h-full flex-col">
        {/* aspect-[4/3] reserves the space, so cards do not jump while images load */}
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-surface-alt p-4">
          {imageUrl && failedImage !== imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailedImage(imageUrl)}
              style={clipPath ? { clipPath } : undefined}
              className={`h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-105 ${
                clipPath ? 'w-auto max-w-full' : 'w-full mix-blend-multiply dark:mix-blend-normal'
              }`}
            />
          ) : (
            <Package className="h-12 w-12 text-fg-muted/50" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="inline-block self-start rounded-full bg-brand-red/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
            {machine.category_name}
          </p>

          <h2 className="mt-3 break-words text-lg font-semibold">{machine.name}</h2>

          <p className="mt-1 text-sm text-fg-muted">Model: {machine.model_number}</p>

          {machine.description && (
            <p className="mt-3 line-clamp-2 text-sm text-fg-muted">{machine.description}</p>
          )}

          <div className="mt-auto pt-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-4">
              <p className="whitespace-nowrap text-lg font-bold tabular-nums">From {formatStartingNpr(machine.price_npr)}</p>

              <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-accent">
                View details
                <ArrowRight
                  className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  )
}

export default MachineCard;
