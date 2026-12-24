
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Braces, Package } from 'lucide-react'

import Button from '../../../../components/ui/Button'
import FormField from '../../../../components/ui/FormField'
import Input from '../../../../components/ui/Input'
import Select from '../../../../components/ui/Select'
import StatusBadge from '../../../../components/ui/StatusBadge'
import Textarea from '../../../../components/ui/Textarea'
import { describedByIds, fieldClass } from '../../../../components/ui/fieldStyles'
import { formatNpr } from '../../../../utils/formatPrice'
import { getImageUrl } from '../../../../utils/imageUrl'
import MachineImageGallery from '../components/MachineImageGallery'

import type {
  AdminMachine,
  MachineCategory,
  MachineImage,
} from '../../../public/machine-catalog/types/machine.types'

import type { MachinePayload } from '../../../../services/api/machines.api'

interface MachineModelFormProps {
  categories: MachineCategory[]
  initialMachine?: AdminMachine
  onSubmit: (data: MachinePayload, files: File[]) => Promise<void>
  onSetPrimaryImage?: (imageId: number) => Promise<MachineImage[]>
  onDeleteImage?: (imageId: number) => Promise<MachineImage[]>
  onCancel?: () => void
  isSubmitting: boolean
  submitLabel: string
}

interface FormValues {
  category_id: string
  name: string
  model_number: string
  slug: string
  description: string
  specifications: string
  price_npr: string
}

const specsExample = JSON.stringify(
  { capacity: '300 items', type: 'Beverage', power: '220 V' },
  null,
  2,
)

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatSpecifications(value: string | null | undefined) {
  if (!value) return ''

  try {
    const parsed = JSON.parse(value)

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      return JSON.stringify(parsed, null, 2)
    }
  } catch {
    // Preserve existing non-JSON specifications.
  }

  return value
}

function toFormValues(machine?: AdminMachine): FormValues {
  return {
    category_id: machine ? String(machine.category_id) : '',
    name: machine?.name ?? '',
    model_number: machine?.model_number ?? '',
    slug: machine?.slug ?? '',
    description: machine?.description ?? '',
    specifications: formatSpecifications(machine?.specifications ?? ''),
    price_npr: machine ? String(machine.price_npr) : '',
  }
}

type SpecsState =
  | { state: 'empty' }
  | { state: 'valid'; count: number }
  | { state: 'invalid'; message: string }

function inspectSpecs(text: string): SpecsState {
  const trimmed = text.trim()

  if (!trimmed) return { state: 'empty' }

  try {
    const parsed: unknown = JSON.parse(trimmed)

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {
        state: 'invalid',
        message: 'Must be an object in { } braces',
      }
    }

    return {
      state: 'valid',
      count: Object.keys(parsed).length,
    }
  } catch {
    return {
      state: 'invalid',
      message: 'Not valid JSON yet',
    }
  }
}

function FormSection({
  title,
  description,
  badge,
  children,
}: {
  title: string
  description?: string
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-fg-muted">{description}</p>
          )}
        </div>

        {badge}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  )
}

function ImageBox({
  url,
  className,
}: {
  url: string | null
  className: string
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div
      className={`flex items-center justify-center overflow-hidden bg-surface-alt ${className}`}
    >
      {url && !failed ? (
        <img
          src={url}
          alt=""
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Package
          className="h-8 w-8 text-fg-muted"
          aria-hidden="true"
        />
      )}
    </div>
  )
}

function MachineModelForm({
  categories,
  initialMachine,
  onSubmit,
  onSetPrimaryImage,
  onDeleteImage,
  onCancel,
  isSubmitting,
  submitLabel,
}: MachineModelFormProps) {
  const priceId = useId()

  const [values, setValues] = useState<FormValues>(() =>
    toFormValues(initialMachine),
  )
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialMachine),
  )
  const [formError, setFormError] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  function updateField<K extends keyof FormValues>(
    field: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function handleNameChange(value: string) {
    setValues((current) => ({
      ...current,
      name: value,
      slug: slugManuallyEdited ? current.slug : createSlug(value),
    }))
  }

  function formatSpecsField() {
    try {
      const parsed: unknown = JSON.parse(values.specifications)

      updateField(
        'specifications',
        JSON.stringify(parsed, null, 2),
      )
    } catch {
      // The button is disabled unless the text is valid JSON.
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    const price = Number(values.price_npr)

    if (!Number.isFinite(price) || price < 0) {
      setFormError('Please enter a valid non-negative price.')
      return
    }

    // The database stores prices in paisa, not rupees.
    const priceInPaisa = Math.round(price * 100)

    if (!Number.isSafeInteger(priceInPaisa)) {
      setFormError('The price is too large.')
      return
    }

    if (!values.category_id || !Number.isInteger(Number(values.category_id))) {
      setFormError('Please select a valid machine category.')
      return
    }

    const specifications = values.specifications.trim()

    if (specifications) {
      try {
        const parsed: unknown = JSON.parse(specifications)

        if (
          typeof parsed !== 'object' ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          setFormError('Specifications must be a JSON object.')
          return
        }
      } catch {
        setFormError('Specifications must contain valid JSON.')
        return
      }
    }

    try {
      await onSubmit(
        {
          category_id: Number(values.category_id),
          name: values.name.trim(),
          model_number: values.model_number.trim(),
          slug: values.slug.trim(),
          description: values.description.trim() || null,
          specifications: specifications
            ? JSON.stringify(JSON.parse(specifications))
            : null,
          base_price_paisa: priceInPaisa,
        },
        selectedFiles,
      )
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      )
    }
  }

  const imageUrl = getImageUrl(initialMachine?.primary_image ?? null)
  const specs = inspectSpecs(values.specifications)

  const priceNumber = Number(values.price_npr)
  const priceValid =
    values.price_npr !== '' &&
    Number.isFinite(priceNumber) &&
    priceNumber >= 0

  const categoryName = categories.find(
    (category) => String(category.id) === values.category_id,
  )?.name

  const baseline = toFormValues(initialMachine)

  const isDirty = (
    Object.keys(values) as (keyof FormValues)[]
  ).some((key) => values[key] !== baseline[key])

  const hasPendingImages = selectedFiles.length > 0

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <FormSection
            title="Basic information"
            description="The machine's name and identification details."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Input
                label="Machine name"
                placeholder="e.g. Smart Vending Machine"
                value={values.name}
                onChange={(event) =>
                  handleNameChange(event.target.value)
                }
                minLength={2}
                maxLength={150}
                required
              />

              <Input
                label="Model number"
                placeholder="e.g. G24-SM-100"
                value={values.model_number}
                onChange={(event) =>
                  updateField('model_number', event.target.value)
                }
                minLength={2}
                maxLength={50}
                required
              />

              <Select
                label="Category"
                value={values.category_id}
                onChange={(event) =>
                  updateField('category_id', event.target.value)
                }
                options={categories.map((category) => ({
                  label: category.name,
                  value: String(category.id),
                }))}
                placeholder="Select a category"
                required
              />

              <Input
                label="URL slug"
                value={values.slug}
                onChange={(event) => {
                  setSlugManuallyEdited(true)
                  updateField('slug', event.target.value)
                }}
                placeholder="smart-vending-machine"
                hint="Lowercase letters, numbers and hyphens. Filled in from the name until you edit it."
                minLength={2}
                maxLength={150}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
              />
            </div>
          </FormSection>

          <FormSection
            title="Pricing and description"
            description="What customers see in the catalogue."
          >
            <div className="space-y-5">
              <div className="max-w-xs">
                <FormField
                  id={priceId}
                  label="Base price"
                  required
                  hint="Enter the amount in rupees."
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-fg-muted">
                      NPR
                    </span>

                    <input
                      id={priceId}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder="150000"
                      value={values.price_npr}
                      onChange={(event) =>
                        updateField('price_npr', event.target.value)
                      }
                      required
                      aria-describedby={describedByIds(
                        priceId,
                        'Enter the amount in rupees.',
                        undefined,
                      )}
                      className={`${fieldClass(false)} pl-12 tabular-nums`}
                    />
                  </div>
                </FormField>
              </div>

              <Textarea
                label="Description"
                placeholder="Describe the machine and its main features..."
                value={values.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                maxLength={5000}
                showCount
                rows={5}
              />
            </div>
          </FormSection>

          <FormSection
            title="Specifications"
            description="Technical details shown on the public machine page."
          >
            <Textarea
              label="Specifications (JSON)"
              placeholder={specsExample}
              value={values.specifications}
              onChange={(event) =>
                updateField('specifications', event.target.value)
              }
              maxLength={10000}
              showCount
              rows={8}
              spellCheck={false}
              className="font-mono text-xs leading-5"
              hint="Each property appears on the public machine page. Short values such as capacity or power are highlighted."
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div aria-live="polite">
                {specs.state === 'empty' && (
                  <StatusBadge tone="neutral">Optional</StatusBadge>
                )}

                {specs.state === 'valid' && (
                  <StatusBadge tone="success">
                    Valid, {specs.count}{' '}
                    {specs.count === 1 ? 'spec' : 'specs'}
                  </StatusBadge>
                )}

                {specs.state === 'invalid' && (
                  <StatusBadge tone="warning">
                    {specs.message}
                  </StatusBadge>
                )}
              </div>

              <div className="flex gap-2">
                {specs.state === 'empty' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateField('specifications', specsExample)
                    }
                  >
                    Use example
                  </Button>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={formatSpecsField}
                  disabled={specs.state !== 'valid'}
                >
                  <Braces className="h-4 w-4" aria-hidden="true" />
                  Format
                </Button>
              </div>
            </div>
          </FormSection>
        </div>

        {/* Side column */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className="rounded-xl border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-fg">
              Catalogue preview
            </h2>

            <p className="mt-1 text-xs text-fg-muted">
              How this machine will look to customers.
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
              <ImageBox key={imageUrl} url={imageUrl} className="h-32" />

              <div className="p-4">
                {categoryName && (
                  <p className="inline-block rounded-full bg-brand-red/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                    {categoryName}
                  </p>
                )}

                <p className="mt-2 font-semibold text-fg">
                  {values.name || 'Machine name'}
                </p>

                <p className="text-xs text-fg-muted">
                  Model: {values.model_number || '—'}
                </p>

                {values.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-fg-muted">
                    {values.description}
                  </p>
                )}

                <p className="mt-3 text-base font-bold tabular-nums text-fg">
                  {priceValid ? formatNpr(priceNumber) : 'NPR —'}
                </p>
              </div>
            </div>
          </section>

          <MachineImageGallery
            images={initialMachine?.images ?? []}
            onFilesChange={setSelectedFiles}
            onSetPrimary={onSetPrimaryImage}
            onDeleteImage={onDeleteImage}
            disabled={isSubmitting}
          />
        </aside>
      </div>

      {/* Floating save bar */}
      <div className="sticky bottom-4 z-10 rounded-xl border border-line bg-card/95 p-3 shadow-lg backdrop-blur">
        {formError && (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            className="flex items-center gap-2 text-sm text-fg-muted"
            aria-live="polite"
          >
            {(isDirty || hasPendingImages) && (
              <span
                className="h-2 w-2 rounded-full bg-brand-red"
                aria-hidden="true"
              />
            )}

            {hasPendingImages
              ? `${selectedFiles.length} new image(s) ready to upload.`
              : isDirty
                ? 'You have unsaved changes.'
                : initialMachine
                  ? 'No changes to save.'
                  : 'Fill in the required fields to continue.'}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            {onCancel && (
              <Button
                type="button"
                variant="secondary"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || categories.length === 0}
              loading={isSubmitting}
              loadingText="Saving..."
            >
              {submitLabel}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

export default MachineModelForm;
