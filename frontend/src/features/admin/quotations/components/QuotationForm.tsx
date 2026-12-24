import { useMemo, useState } from 'react'
import { PackageOpen, Plus, Trash2 } from 'lucide-react'

import Button from '../../../../components/ui/Button'
import Input from '../../../../components/ui/Input'
import Select from '../../../../components/ui/Select'
import Textarea from '../../../../components/ui/Textarea'
import { formatPaisa } from '../../../../utils/quotationFormatters'
import type { AdminEnquiryDetails } from '../../enquiries/types/enquiry.types'

import type {
  AdminQuotation,
  CreateQuotationInput,
  QuotationEnquiryOption,
  QuotationMachineOption,
} from '../types/quotation.types'

interface Props {
  enquiries: QuotationEnquiryOption[]
  machines: QuotationMachineOption[]
  quotation?: AdminQuotation
  source?: AdminEnquiryDetails | null
  submitting: boolean
  onSubmit: (input: CreateQuotationInput) => Promise<void>
  onCancel?: () => void
}

interface FormItem {
  machine_model_id: number
  quantity: number
  description: string
  unit_price_paisa: number
}

export default function QuotationForm({
  enquiries,
  machines,
  quotation,
  source,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [enquiryId, setEnquiryId] = useState(String(quotation?.enquiry_id ?? source?.id ?? ''))
  const [items, setItems] = useState<FormItem[]>(() => quotation?.items?.map(({ machine_model_id, quantity, description, unit_price_paisa }) => ({
    machine_model_id, quantity, description, unit_price_paisa,
  })) ?? (source?.items ?? []).flatMap(item => {
    const model = machines.find(machine => machine.id === item.machine_model_id)
    return model ? [{
      machine_model_id: model.id, quantity: item.quantity,
      description: `${model.name} (${model.model_number})`, unit_price_paisa: Math.round(model.price_npr * 100),
    }] : []
  }))
  const [discount, setDiscount] = useState(quotation ? String(quotation.discount_paisa / 100) : '0')
  const [tax, setTax] = useState(quotation ? String(quotation.tax_amount_paisa / 100) : '0')
  const [validUntil, setValidUntil] = useState((quotation?.valid_until ?? '').slice(0, 10))
  const [terms, setTerms] = useState(quotation?.terms ?? '')
  const [error, setError] = useState('')

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.unit_price_paisa, 0),
    [items]
  )

  const discountPaisa = Math.round(Number(discount || 0) * 100)
  const taxPaisa = Math.round(Number(tax || 0) * 100)
  const total = subtotal - discountPaisa + taxPaisa

  const discountTooHigh = items.length > 0 && discountPaisa > subtotal

  function addItem() {
    const firstMachine = machines[0]
    if (!firstMachine) return

    setItems((current) => [
      ...current,
      {
        machine_model_id: firstMachine.id,
        quantity: 1,
        description: `${firstMachine.name} (${firstMachine.model_number})`,
        unit_price_paisa: Math.round(firstMachine.price_npr * 100),
      },
    ])
  }

  function updateItem(index: number, changes: Partial<FormItem>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...changes } : item))
    )
  }

  function changeMachine(index: number, machineId: number) {
    const machine = machines.find((item) => item.id === machineId)
    if (!machine) return

    updateItem(index, {
      machine_model_id: machine.id,
      description: `${machine.name} (${machine.model_number})`,
      unit_price_paisa: Math.round(machine.price_npr * 100),
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!quotation && !enquiryId) {
      setError('Please select an enquiry.')
      return
    }

    if (items.length === 0) {
      setError('Add at least one machine to the quotation.')
      return
    }

    if (
      items.some(
        (item) =>
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0 ||
          !Number.isSafeInteger(item.unit_price_paisa) ||
          item.unit_price_paisa < 0
      )
    ) {
      setError('Check the quantities and prices. They must be valid numbers.')
      return
    }

    if (
      !Number.isFinite(discountPaisa) ||
      !Number.isFinite(taxPaisa) ||
      discountPaisa < 0 ||
      taxPaisa < 0 ||
      discountPaisa > subtotal ||
      !Number.isSafeInteger(total) ||
      total < 0
    ) {
      setError('Please check the discount, tax and quotation total.')
      return
    }

    const input: CreateQuotationInput = {
      enquiry_id: Number(enquiryId || quotation?.enquiry_id),
      items: items.map((item) => ({
        machine_model_id: item.machine_model_id,
        quantity: item.quantity,
        description: item.description.trim() || undefined,
        unit_price_paisa: item.unit_price_paisa,
      })),
      discount_paisa: discountPaisa,
      tax_amount_paisa: taxPaisa,
      valid_until: validUntil || null,
      terms: terms.trim() || null,
    }

    try {
      await onSubmit(input)
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'The quotation could not be saved. Please try again.'
      )
    }
  }

  const machineOptions = machines.map((machine) => ({
    label: `${machine.name} (${machine.model_number})`,
    value: String(machine.id),
  }))

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          {!quotation && (
            <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
              <h2 className="text-base font-semibold text-fg">Customer enquiry</h2>
              <p className="mt-1 text-sm text-fg-muted">Choose the enquiry this quotation answers.</p>

              <div className="mt-5">
                <Select
                  label="Enquiry"
                  disabled={Boolean(source)}
                  required
                  value={enquiryId}
                  onChange={(event) => setEnquiryId(event.target.value)}
                  placeholder="Select an enquiry"
                  options={enquiries.map((enquiry) => ({
                    label: `${enquiry.enquiry_number} — ${enquiry.customer_name} (${enquiry.status})`,
                    value: String(enquiry.id),
                  }))}
                  hint={
                    enquiries.length === 0
                      ? 'No eligible enquiries are currently available.'
                      : undefined
                  }
                />
              </div>
            </section>
          )}

          <section
            aria-labelledby="items-heading"
            className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="items-heading" className="text-base font-semibold text-fg">
                  Quotation items
                </h2>
                <p className="mt-1 text-sm text-fg-muted">
                  Add the machines and quantities being quoted.
                </p>
                {source?.items.some(item => !machines.some(model => model.id === item.machine_model_id)) && (
                  <p className="mt-2 text-sm text-amber-700">Some requested models are unavailable. Review the items before saving.</p>
                )}
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addItem}
                disabled={machines.length === 0}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add machine
              </Button>
            </div>

            {items.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-line bg-surface-alt px-6 py-10 text-center">
                <PackageOpen className="mx-auto h-9 w-9 text-fg-muted" aria-hidden="true" />
                <p className="mt-3 font-medium text-fg">No machines added yet</p>
                <p className="mt-1 text-sm text-fg-muted">
                  Use “Add machine” to start building this quotation.
                </p>
              </div>
            ) : (
              <ul className="mt-5 space-y-4">
                {items.map((item, index) => (
                  <li
                    key={index}
                    className="rounded-xl border border-line border-l-4 border-l-brand-red bg-surface p-4"
                  >
                    <p className="text-xs font-semibold text-fg-muted">Item {index + 1}</p>

                    <div className="mt-3 grid gap-4 md:grid-cols-12">
                      <div className="md:col-span-6">
                        <Select
                          label="Machine"
                          value={String(item.machine_model_id)}
                          onChange={(event) => changeMachine(index, Number(event.target.value))}
                          options={machineOptions}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Input
                          label="Quantity"
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(index, { quantity: Number(event.target.value) })
                          }
                        />
                      </div>

                      <div className="md:col-span-4">
                        <Input
                          label="Unit price (NPR)"
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price_paisa / 100}
                          onChange={(event) =>
                            updateItem(index, {
                              unit_price_paisa: Math.round(Number(event.target.value) * 100),
                            })
                          }
                        />
                      </div>

                      <div className="md:col-span-12">
                        <Input
                          label="Description"
                          value={item.description}
                          onChange={(event) => updateItem(index, { description: event.target.value })}
                          maxLength={500}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                      <p className="text-sm text-fg-muted">
                        Line total{' '}
                        <span className="ml-1 text-base font-bold tabular-nums text-fg">
                          {formatPaisa(item.quantity * item.unit_price_paisa)}
                        </span>
                      </p>

                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))
                        }
                        aria-label={`Remove item ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-fg">Terms and conditions</h2>
            <p className="mt-1 text-sm text-fg-muted">Payment, delivery or warranty terms shown to the customer.</p>

            <div className="mt-5">
              <Textarea
                label="Terms"
                rows={5}
                maxLength={5000}
                showCount
                value={terms}
                onChange={(event) => setTerms(event.target.value)}
                placeholder="Enter payment, delivery or warranty terms..."
              />
            </div>
          </section>
        </div>

        {/* Side column */}
        <aside className="lg:sticky lg:top-24">
          <section
            aria-labelledby="summary-heading"
            className="rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm"
          >
            <h2 id="summary-heading" className="text-sm font-semibold text-fg">
              Pricing and validity
            </h2>

            <div className="mt-4 space-y-4">
              <Input
                label="Discount (NPR)"
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                error={discountTooHigh ? 'The discount cannot be more than the subtotal.' : undefined}
              />

              <Input
                label="Tax (NPR)"
                type="number"
                min="0"
                step="0.01"
                value={tax}
                onChange={(event) => setTax(event.target.value)}
              />

              <Input
                label="Valid until"
                type="date"
                value={validUntil}
                onChange={(event) => setValidUntil(event.target.value)}
                hint="Optional. Customers see how long the quotation stays valid."
              />
            </div>

            <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">Subtotal</dt>
                <dd className="font-medium tabular-nums text-fg">{formatPaisa(subtotal)}</dd>
              </div>

              {discountPaisa > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-fg-muted">Discount</dt>
                  <dd className="font-medium tabular-nums text-success">− {formatPaisa(discountPaisa)}</dd>
                </div>
              )}

              {taxPaisa > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-fg-muted">Tax</dt>
                  <dd className="font-medium tabular-nums text-fg">{formatPaisa(taxPaisa)}</dd>
                </div>
              )}

              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
                <dt className="font-semibold text-fg">Total</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-accent">{formatPaisa(total)}</dd>
              </div>
            </dl>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={submitting}
                loadingText="Saving..."
                disabled={items.length === 0}
              >
                {quotation ? 'Save changes' : 'Create draft'}
              </Button>

              {onCancel && (
                <Button type="button" variant="secondary" fullWidth onClick={onCancel} disabled={submitting}>
                  Cancel
                </Button>
              )}
            </div>
          </section>
        </aside>
      </div>
    </form>
  )
}
