import { useCallback, useId, useState } from 'react'
import { ImagePlus, LoaderCircle, Star, Trash2, X } from 'lucide-react'

import Button from '../../../../components/ui/Button'
import StatusBadge from '../../../../components/ui/StatusBadge'
import { getImageUrl } from '../../../../utils/imageUrl'

import type { MachineImage } from '../../../public/machine-catalog/types/machine.types'

interface MachineImageGalleryProps {
  images?: MachineImage[]
  onFilesChange: (files: File[]) => void
  onSetPrimary?: (imageId: number) => Promise<MachineImage[]>
  onDeleteImage?: (imageId: number) => Promise<MachineImage[]>
  disabled?: boolean
}

const MAX_IMAGES = 8
const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function FilePreview({ file }: { file: File }) {
  const preview = useCallback((node: HTMLImageElement | null) => {
    if (!node) return
    const url = URL.createObjectURL(file)
    node.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={preview} alt={file.name} className="h-full w-full object-cover" />
}

function MachineImageGallery({
  images = [],
  onFilesChange,
  onSetPrimary,
  onDeleteImage,
  disabled = false,
}: MachineImageGalleryProps) {
  const inputId = useId()

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [busyImageId, setBusyImageId] = useState<number | null>(null)
  const [currentImages, setCurrentImages] = useState<MachineImage[]>(images)

  const remainingSlots = Math.max( 0,
        MAX_IMAGES - currentImages.length - selectedFiles.length,
 )

  function updateSelectedFiles(files: File[]) {
    setSelectedFiles(files)
    onFilesChange(files)
  }

  function handleFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    setError('')

    const incomingFiles = Array.from(event.target.files ?? [])
    // Allow selecting the same file again after removing it.
    event.target.value = ''

    if (incomingFiles.length === 0) return

    const validFiles: File[] = []

    for (const file of incomingFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`${file.name}: only JPEG, PNG, and WebP images are allowed.`)
        continue
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: image size must not exceed 5 MB.`)
        continue
      }

      validFiles.push(file)
    }

    const availableSlots = MAX_IMAGES - currentImages.length - selectedFiles.length

    if (validFiles.length > availableSlots) {
      setError(`You can add only ${Math.max(0, availableSlots)} more image(s). Maximum is ${MAX_IMAGES}.`)
    }

    const filesToAdd = validFiles.slice(0, Math.max(0, availableSlots))

    if (filesToAdd.length > 0) {
      updateSelectedFiles([...selectedFiles, ...filesToAdd])
    }
  }

  function removeSelectedFile(index: number) {
    updateSelectedFiles(selectedFiles.filter((_, fileIndex) => fileIndex !== index))
    setError('')
  }

  async function handleSetPrimary(imageId: number) {
        if (!onSetPrimary) return

        try {
            setError('')
            setBusyImageId(imageId)

            const updatedImages = await onSetPrimary(imageId)
            setCurrentImages(updatedImages)
        } catch (error) {
            setError(
            error instanceof Error
                ? error.message
                : 'Could not update the primary image.',
            )
        } finally {
            setBusyImageId(null)
        }
    }

  async function handleDelete(imageId: number) {
        if (!onDeleteImage) return

        const confirmed = window.confirm(
            'Delete this machine image? This cannot be undone.',
        )

        if (!confirmed) return

        try {
            setError('')
            setBusyImageId(imageId)

            const updatedImages = await onDeleteImage(imageId)
            setCurrentImages(updatedImages)
        } catch (error) {
            setError(
            error instanceof Error
                ? error.message
                : 'Could not delete the image.',
            )
        } finally {
            setBusyImageId(null)
        }
    }

  return (
    <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-fg">Machine images</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Add up to {MAX_IMAGES} images. The primary image appears first in the catalogue.
          </p>
        </div>

        <StatusBadge tone="neutral">
          {currentImages.length + selectedFiles.length}/{MAX_IMAGES} images
        </StatusBadge>
      </div>

      <div className="mt-5">
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled || remainingSlots === 0}
          onChange={handleFileSelection}
          className="sr-only"
        />

        <label
          htmlFor={inputId}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface-alt p-6 text-center transition-colors ${
            disabled || remainingSlots === 0
              ? 'cursor-not-allowed opacity-50'
              : 'hover:border-accent hover:bg-surface'
          }`}
        >
          <ImagePlus className="h-8 w-8 text-fg-muted" aria-hidden="true" />
          <span className="mt-2 text-sm font-semibold text-fg">
            Choose images
          </span>
          <span className="mt-1 text-xs text-fg-muted">
            JPEG, PNG or WebP · Maximum 5 MB each
          </span>
          <span className="mt-1 text-xs text-fg-muted">
            {remainingSlots} upload slot(s) remaining
          </span>
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {currentImages.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 text-sm font-semibold text-fg">Uploaded images</h3>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {currentImages.map((image) => {
              const isPrimary = Boolean(image.is_primary)
              const imageUrl = getImageUrl(image.image_path)
              const isBusy = busyImageId === image.id

              return (
                <div
                  key={image.id}
                  className="overflow-hidden rounded-lg border border-line bg-surface"
                >
                  <div className="relative aspect-[4/3] bg-surface-alt">
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt="Machine"
                        className="h-full w-full object-cover"
                      />
                    )}

                    {isPrimary && (
                      <span className="absolute left-2 top-2">
                        <StatusBadge tone="success">Primary</StatusBadge>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 p-2">
                    {!isPrimary && onSetPrimary && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={disabled || isBusy || busyImageId !== null}
                        onClick={() => void handleSetPrimary(image.id)}
                      >
                        {isBusy ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Star className="h-3.5 w-3.5" />
                        )}
                        Primary
                      </Button>
                    )}

                    {onDeleteImage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={disabled || isBusy || busyImageId !== null}
                        onClick={() => void handleDelete(image.id)}
                        aria-label="Delete image"
                      >
                        {isBusy ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 text-sm font-semibold text-fg">
            Images waiting to upload
          </h3>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {selectedFiles.map((file, index) => (
              <div
                key={`${file.name}-${file.size}-${index}`}
                className="overflow-hidden rounded-lg border border-line bg-surface"
              >
                <div className="relative aspect-[4/3] bg-surface-alt">
                  <FilePreview file={file} />
                  <button
                    type="button"
                    onClick={() => removeSelectedFile(index)}
                    disabled={disabled}
                    aria-label={`Remove ${file.name}`}
                    className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="truncate p-2 text-xs text-fg-muted" title={file.name}>
                  {file.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-fg-muted">
        New images are uploaded when you save the machine model.
      </p>
    </section>
  )
}

export default MachineImageGallery
