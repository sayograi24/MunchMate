import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, PackageOpen } from 'lucide-react'

import Button from '../../../../components/ui/Button'
import ErrorMessage from '../../../../components/ui/ErrorMessage'
import RecordTable, { type RecordColumn } from '../../../../components/ui/RecordTable'
import Select from '../../../../components/ui/Select'
import Skeleton from '../../../../components/ui/Skeleton'
import { fieldClass } from '../../../../components/ui/fieldStyles'
import { useDelayedVisible } from '../../../../hooks/useDelayedVisible'
import { getAdminQuotationById, getAdminQuotations } from '../../../../services/api/quotations.api'
import { createOrder, getQuotationRemainingItems } from '../../../../services/api/orders.api'
import { getApiErrorMessage } from '../../../../utils/getApiErrorMessage'
import { formatOrderAmount } from '../../../../utils/orderFormatters'

import type { AdminQuotation } from '../../quotations/types/quotation.types'

import type {
  RemainingQuotationItem,
  QuotationRemainingResponse,
  CreateOrderItemInput,
} from '../types/order.types'

export default function CreateOrderForm({ initialQuotationId = '' }: { initialQuotationId?: string }) {
  const navigate = useNavigate()

  // null means "not loaded yet"
  const [quotations, setQuotations] = useState<AdminQuotation[] | null>(null)
  const [quotationsError, setQuotationsError] = useState('')
  const [quotationsReload, setQuotationsReload] = useState(0)

  const [quotationId, setQuotationId] = useState(initialQuotationId)
  const [quotationData, setQuotationData] = useState<QuotationRemainingResponse | null>(null)
  const [itemsError, setItemsError] = useState('')
  const [itemsReload, setItemsReload] = useState(0)

  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [loadingItems, setLoadingItems] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const loadingQuotations = quotations === null && !quotationsError
  const showSkeleton = useDelayedVisible(loadingQuotations)

  useEffect(() => {
    let cancelled = false

    async function loadQuotations() {
      try {
        setQuotationsError('')

        const options = initialQuotationId
          ? [(await getAdminQuotationById(Number(initialQuotationId))).quotation]
          : (await getAdminQuotations()).quotations

        if (!cancelled) {
          setQuotations(options.filter((quotation) => quotation.status === 'accepted'))
        }
      } catch {
        if (!cancelled) setQuotationsError('Unable to load accepted quotations.')
      }
    }

    void loadQuotations()
    return () => {
      cancelled = true
    }
  }, [quotationsReload, initialQuotationId])

  useEffect(() => {
    if (!quotationId) return

    let active = true

    async function loadRemainingItems() {
      try {
        setLoadingItems(true)
        setItemsError('')
        setError('')
        setQuotationData(null)
        setQuantities({})

        const response = await getQuotationRemainingItems(Number(quotationId))

        if (active) setQuotationData(response)
      } catch (err) {
        if (active) setItemsError(getApiErrorMessage(err, 'Unable to load the quotation items.'))
      } finally {
        if (active) setLoadingItems(false)
      }
    }

    void loadRemainingItems()

    return () => {
      active = false
    }
  }, [quotationId, itemsReload])

  const selectedItems = useMemo(() => {
    return Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([id, quantity]) => ({
        quotation_item_id: Number(id),
        quantity,
      }))
  }, [quantities])

  const selectedSubtotal = useMemo(() => {
    if (!quotationData) return 0

    return selectedItems.reduce((total, selected) => {
      const item = quotationData.items.find((entry) => entry.quotation_item_id === selected.quotation_item_id)

      return total + (item?.unit_price_paisa ?? 0) * selected.quantity
    }, 0)
  }, [quotationData, selectedItems])

  const selectedQuantity = selectedItems.reduce((total, item) => total + item.quantity, 0)

  function updateQuantity(item: RemainingQuotationItem, value: number) {
    const safeValue = Math.max(0, Math.min(item.remaining_quantity, Number.isFinite(value) ? value : 0))

    setQuantities((previous) => ({
      ...previous,
      [item.quotation_item_id]: safeValue,
    }))
  }

  function selectAllRemaining() {
    if (!quotationData) return

    setQuantities(
      Object.fromEntries(
        quotationData.items
          .filter((item) => item.remaining_quantity > 0)
          .map((item) => [item.quotation_item_id, item.remaining_quantity])
      )
    )
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!quotationId || !quotationData) {
      setError('Please select a quotation.')
      return
    }

    if (selectedItems.length === 0) {
      setError('Please select at least one machine.')
      return
    }

    const items: CreateOrderItemInput[] = selectedItems

    try {
      setSubmitting(true)
      setError('')

      const response = await createOrder({
        quotation_id: Number(quotationId),
        items,
      })

      navigate(`/admin/orders/${response.order.id}`)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Something went wrong. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const columns: RecordColumn<RemainingQuotationItem>[] = [
    {
      key: 'machine',
      header: 'Machine',
      render: (item) => (
        <>
          <span className="block">{item.current_machine_name}</span>
          <span className="block font-mono text-xs font-normal text-fg-muted">{item.model_number}</span>
          <span className="mt-1 block text-xs font-normal text-fg-muted">{item.description}</span>
        </>
      ),
    },
    { key: 'quoted', header: 'Quoted', align: 'right', render: (item) => item.quoted_quantity },
    { key: 'ordered', header: 'Already ordered', align: 'right', render: (item) => item.ordered_quantity },
    {
      key: 'remaining',
      header: 'Remaining',
      align: 'right',
      render: (item) => <span className="font-semibold text-fg">{item.remaining_quantity}</span>,
    },
    {
      key: 'unit',
      header: 'Unit price',
      align: 'right',
      render: (item) => formatOrderAmount(item.unit_price_paisa),
    },
    {
      key: 'quantity',
      header: 'Order quantity',
      align: 'right',
      render: (item) =>
        item.remaining_quantity === 0 ? (
          <span className="text-xs text-fg-muted">Fully ordered</span>
        ) : (
          <span className="inline-flex items-center justify-end gap-2">
            <input
              type="number"
              min={0}
              max={item.remaining_quantity}
              step={1}
              disabled={submitting}
              value={quantities[item.quotation_item_id] ?? 0}
              onChange={(event) => updateQuantity(item, Number(event.target.value))}
              aria-label={`Order quantity for ${item.current_machine_name}`}
              className={`${fieldClass(false)} w-20 tabular-nums`}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={submitting}
              onClick={() => updateQuantity(item, item.remaining_quantity)}
              aria-label={`Order all remaining ${item.current_machine_name}`}
            >
              Max
            </Button>
          </span>
        ),
    },
  ]

  const allOrdered = quotationData?.items.every((item) => item.remaining_quantity === 0) ?? false
  const customerName = quotationData
    ? quotationData.quotation.company_name || quotationData.quotation.customer_name
    : ''

  if (loadingQuotations) {
    return (
      <div role="status" aria-label="Loading accepted quotations" className="min-h-[32rem]">
        {showSkeleton && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-72 rounded-xl" />
            </div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        )}
      </div>
    )
  }

  if (quotationsError) {
    return (
      <ErrorMessage
        title="Unable to load the form"
        message={quotationsError}
        onRetry={() => setQuotationsReload((key) => key + 1)}
      />
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-fg">Accepted quotation</h2>
            <p className="mt-1 text-sm text-fg-muted">Only accepted quotations can be converted into orders.</p>

            <div className="mt-5">
              <Select
                label="Quotation"
                value={quotationId}
                onChange={(event) => {
                  setQuotationId(event.target.value)
                  setQuotationData(null)
                  setQuantities({})
                  setItemsError('')
                  setLoadingItems(Boolean(event.target.value))
                }}
                disabled={submitting || Boolean(initialQuotationId)}
                placeholder="Choose a quotation"
                options={(quotations ?? []).map((quotation) => ({
                  value: String(quotation.id),
                  label: `${quotation.quotation_number} — ${quotation.company_name || quotation.customer_name}`,
                }))}
              />
            </div>

            {quotations && quotations.length === 0 && (
              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>No accepted quotations are currently available.</p>
              </div>
            )}
          </section>

          {loadingItems && (
            <div role="status" aria-label="Loading quotation items">
              <Skeleton className="h-72 rounded-xl" />
            </div>
          )}

          {itemsError && (
            <ErrorMessage
              title="Unable to load the quotation items"
              message={itemsError}
              onRetry={() => setItemsReload((key) => key + 1)}
            />
          )}

          {quotationData && !loadingItems && (
            <section
              aria-labelledby="order-items-heading"
              className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="order-items-heading" className="text-base font-semibold text-fg">
                    Machines and quantities
                  </h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Choose how many units to include in this order. You can create another order later for the
                    remaining quantities.
                  </p>
                </div>

                {!allOrdered && (
                  <Button type="button" variant="secondary" size="sm" onClick={selectAllRemaining} disabled={submitting}>
                    Order all remaining
                  </Button>
                )}
              </div>

              {allOrdered && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>All quantities in this quotation have already been ordered.</p>
                </div>
              )}

              <div className="mt-5">
                <RecordTable
                  caption="Quotation items"
                  columns={columns}
                  rows={quotationData.items}
                  getKey={(item) => item.quotation_item_id}
                />
              </div>
            </section>
          )}
        </div>

        {/* Side column */}
        <aside className="lg:sticky lg:top-24">
          <section
            aria-labelledby="order-summary-heading"
            className="rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm"
          >
            <h2 id="order-summary-heading" className="text-sm font-semibold text-fg">
              Order summary
            </h2>

            {quotationData ? (
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-fg-muted">Customer</dt>
                  <dd className="mt-0.5 font-medium text-fg">{customerName}</dd>
                </div>

                <div>
                  <dt className="text-xs text-fg-muted">Quotation</dt>
                  <dd className="mt-0.5 font-mono font-medium text-fg">
                    {quotationData.quotation.quotation_number}
                  </dd>
                </div>

                <div className="flex justify-between gap-4 border-t border-line pt-3">
                  <dt className="text-fg-muted">Quotation total</dt>
                  <dd className="font-medium tabular-nums text-fg">
                    {formatOrderAmount(quotationData.quotation.total_amount_paisa)}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-fg-muted">Machines selected</dt>
                  <dd className="font-medium tabular-nums text-fg">{selectedQuantity}</dd>
                </div>

                <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                  <dt className="font-semibold text-fg">Selected subtotal</dt>
                  <dd className="text-xl font-extrabold tabular-nums text-accent">
                    {formatOrderAmount(selectedSubtotal)}
                  </dd>
                </div>
              </dl>
            ) : (
              <div className="mt-4 rounded-lg bg-surface-alt p-4 text-center">
                <PackageOpen className="mx-auto h-8 w-8 text-fg-muted" aria-hidden="true" />
                <p className="mt-2 text-sm text-fg-muted">Choose a quotation to see the order details here.</p>
              </div>
            )}

            <p className="mt-4 text-xs leading-5 text-fg-muted">
              The subtotal is before any quotation discount or tax. The server works out the final order discount,
              tax and total from the original quotation.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger"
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
                loadingText="Creating order..."
                disabled={loadingItems || !quotationData || selectedItems.length === 0}
              >
                Create order
              </Button>

              <Button
                type="button"
                variant="secondary"
                fullWidth
                disabled={submitting}
                onClick={() => navigate('/admin/orders')}
              >
                Cancel
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </form>
  )
}
