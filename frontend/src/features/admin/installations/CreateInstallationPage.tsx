import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, PackageOpen } from 'lucide-react'

import Button from '../../../components/ui/Button'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Input from '../../../components/ui/Input'
import Select from '../../../components/ui/Select'
import Skeleton from '../../../components/ui/Skeleton'
import StatusBadge from '../../../components/ui/StatusBadge'
import Textarea from '../../../components/ui/Textarea'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getAdminDeliveries } from '../../../services/api/deliveries.api'
import { createInstallation } from '../../../services/api/installations.api'
import { getApiErrorMessage } from '../../../utils/getApiErrorMessage'
import { getRecordStatus } from '../../../utils/recordStatus'
import { usePageTitle } from '../../../utils/usePageTitle'

import type { AdminDelivery } from '../deliveries/types/delivery.types'

export default function CreateInstallationPage() {
  usePageTitle('Create installation')
  const navigate = useNavigate()

  // null means "not loaded yet"
  const [deliveries, setDeliveries] = useState<AdminDelivery[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedDeliveryId, setSelectedDeliveryId] = useState('')

  const [addressLine, setAddressLine] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [province, setProvince] = useState('')
  const [country, setCountry] = useState('Nepal')
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const loading = deliveries === null && !loadError
  const showSkeleton = useDelayedVisible(loading)

  useEffect(() => {
    let cancelled = false

    async function loadDeliveries() {
      try {
        setLoadError('')

        const response = await getAdminDeliveries()
        if (cancelled) return

        // Only deliveries with delivered machines can be used here.
        setDeliveries(
          response.data.filter(
            (delivery) =>
              delivery.status === 'delivered' || delivery.status === 'partially_delivered'
          )
        )
      } catch {
        if (!cancelled) setLoadError('Unable to load delivered shipments.')
      }
    }

    void loadDeliveries()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const options = useMemo(() => deliveries ?? [], [deliveries])

  const selectedDelivery = useMemo(
    () => options.find((delivery) => String(delivery.id) === selectedDeliveryId) ?? null,
    [options, selectedDeliveryId]
  )

  function handleDeliveryChange(value: string) {
    setSelectedDeliveryId(value)
    setError('')

    const delivery = options.find((item) => String(item.id) === value)

    if (!delivery) return

    setAddressLine(delivery.address_line)
    setCity(delivery.city)
    setDistrict(delivery.district ?? '')
    setProvince(delivery.province ?? '')
    setCountry(delivery.country)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedDelivery) {
      setError('Please select a delivered shipment.')
      return
    }

    try {
      setSubmitting(true)
      setError('')

      const response = await createInstallation({
        order_id: selectedDelivery.order_id,
        delivery_id: selectedDelivery.id,
        address_line: addressLine.trim(),
        city: city.trim(),
        district: district.trim(),
        province: province.trim(),
        country: country.trim(),
        ...(notes.trim() && { notes: notes.trim() }),
      })

      navigate(`/admin/installations/${response.installationId}`)
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to create installation. Confirm that the selected delivery contains delivered machines.'
        )
      )
    } finally {
      setSubmitting(false)
    }
  }

  const deliveryStatus = selectedDelivery ? getRecordStatus(selectedDelivery.status) : null

  return (
    <div>
      <Link
        to="/admin/installations"
        className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Installations
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Create installation</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Create an installation record for machines that have already been delivered.
        </p>
      </div>

      <div className="mt-8">
        {loading && (
          <div role="status" aria-label="Loading delivered shipments" className="min-h-[32rem]">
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
        )}

        {loadError && (
          <ErrorMessage
            title="Unable to load the form"
            message={loadError}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        )}

        {deliveries !== null && (
          <form onSubmit={handleSubmit}>
            <div className="grid items-start gap-6 lg:grid-cols-3">
              {/* Main column */}
              <div className="space-y-6 lg:col-span-2">
                <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
                  <h2 className="text-base font-semibold text-fg">Delivered shipment</h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Choose the delivery whose machines are being installed.
                  </p>

                  <div className="mt-5">
                    <Select
                      label="Shipment"
                      required
                      value={selectedDeliveryId}
                      onChange={(event) => handleDeliveryChange(event.target.value)}
                      disabled={options.length === 0}
                      placeholder={
                        options.length === 0
                          ? 'No delivered shipments available'
                          : 'Select a delivered shipment'
                      }
                      options={options.map((delivery) => ({
                        value: String(delivery.id),
                        label: `${delivery.delivery_number} — ${delivery.order_number}`,
                      }))}
                    />
                  </div>

                  {options.length === 0 && (
                    <div
                      role="status"
                      className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>
                        An installation can only be created after at least one machine has been
                        delivered.
                      </p>
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
                  <h2 className="text-base font-semibold text-fg">Installation address</h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Copied from the selected delivery. You can adjust it if the installation needs a
                    different location.
                  </p>

                  <div className="mt-5 space-y-5">
                    <Input
                      label="Address"
                      value={addressLine}
                      onChange={(event) => setAddressLine(event.target.value)}
                      required
                    />

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Input
                        label="City"
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                        required
                      />

                      <Input
                        label="District"
                        value={district}
                        onChange={(event) => setDistrict(event.target.value)}
                      />

                      <Input
                        label="Province"
                        value={province}
                        onChange={(event) => setProvince(event.target.value)}
                      />

                      <Input
                        label="Country"
                        value={country}
                        onChange={(event) => setCountry(event.target.value)}
                        required
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6">
                  <h2 className="text-base font-semibold text-fg">Installation notes</h2>
                  <p className="mt-1 text-sm text-fg-muted">Optional instructions for the technician.</p>

                  <div className="mt-5">
                    <Textarea
                      label="Notes"
                      rows={4}
                      maxLength={1000}
                      showCount
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Special installation instructions..."
                    />
                  </div>
                </section>
              </div>

              {/* Side column */}
              <aside className="lg:sticky lg:top-24">
                <section
                  aria-labelledby="selected-heading"
                  className="rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm"
                >
                  <h2 id="selected-heading" className="text-sm font-semibold text-fg">
                    Selected shipment
                  </h2>

                  {selectedDelivery ? (
                    <dl className="mt-4 space-y-4 text-sm">
                      <div>
                        <dt className="text-xs text-fg-muted">Delivery</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-fg">
                          {selectedDelivery.delivery_number}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs text-fg-muted">Order</dt>
                        <dd className="mt-0.5 font-mono font-medium text-fg">
                          {selectedDelivery.order_number}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs text-fg-muted">Machines delivered</dt>
                        <dd className="mt-0.5 font-medium tabular-nums text-fg">
                          {selectedDelivery.delivered_items} of {selectedDelivery.total_items}
                        </dd>
                      </div>

                      {deliveryStatus && (
                        <div>
                          <StatusBadge tone={deliveryStatus.tone}>{deliveryStatus.label}</StatusBadge>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <div className="mt-4 rounded-lg bg-surface-alt p-4 text-center">
                      <PackageOpen className="mx-auto h-8 w-8 text-fg-muted" aria-hidden="true" />
                      <p className="mt-2 text-sm text-fg-muted">
                        Choose a shipment to see its details here.
                      </p>
                    </div>
                  )}

                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-xs font-semibold text-fg">After creating the installation</p>
                    <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-5 text-fg-muted">
                      <li>Assign the delivered machines</li>
                      <li>Schedule the technician visit</li>
                      <li>Start it on the day, then mark it completed</li>
                    </ol>
                  </div>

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
                      loadingText="Creating..."
                      disabled={!selectedDeliveryId}
                    >
                      Create installation
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      disabled={submitting}
                      onClick={() => navigate('/admin/installations')}
                    >
                      Cancel
                    </Button>
                  </div>
                </section>
              </aside>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
