import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Info,
  MapPin,
  Package,
  PackagePlus,
  Play,
  Save,
  StickyNote,
  User,
  Wrench,
  XCircle,
} from 'lucide-react'

import Button, { buttonStyles } from '../../../components/ui/Button'
import ConfirmDialog from '../../../components/ui/ConfirmDialog'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Input from '../../../components/ui/Input'
import ProgressSteps from '../../../components/ui/ProgressSteps'
import RecordTable, { type RecordColumn } from '../../../components/ui/RecordTable'
import Skeleton from '../../../components/ui/Skeleton'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { formatDateTime, toDateTimeLocal } from '../../../utils/formatDate'
import { getApiErrorMessage } from '../../../utils/getApiErrorMessage'
import { getRecordStatus } from '../../../utils/recordStatus'
import { usePageTitle } from '../../../utils/usePageTitle'

import {
  getAdminInstallations,
  getAdminInstallationById,
  assignInstallationItems,
  updateInstallationSchedule,
  startInstallation,
  completeInstallation,
} from '../../../services/api/installations.api'

import { getAdminDeliveries, getAdminDeliveryById } from '../../../services/api/deliveries.api'

import type { InstallationDetails } from './types/installation.types'
import type { AdminDeliveryItem } from '../deliveries/types/delivery.types'

import InstallationStatusBadge from './components/InstallationStatusBadge'
import { getInstallationProgress, installationSteps } from './installationStatus'

interface AvailableInstallationItem {
  reservation_id: number
  serial_number: string
  machine_model_id: number
  delivery_number: string
  delivered_at: string | null
}

type AssignedItem = InstallationDetails['items'][number]

const assignedColumns: RecordColumn<AssignedItem>[] = [
  {
    key: 'serial',
    header: 'Serial number',
    render: (item) => <span className="font-mono">{item.serial_number}</span>,
  },
  { key: 'model', header: 'Machine model ID', render: (item) => item.machine_model_id },
  { key: 'delivery', header: 'Delivery ID', render: (item) => item.delivery_id },
  {
    key: 'delivered',
    header: 'Delivered at',
    render: (item) => (item.delivered_at ? formatDateTime(item.delivered_at) : '—'),
  },
]

export default function InstallationDetailsPage() {
  usePageTitle('Installation details')

  const { id } = useParams<{ id: string }>()

  const installationId = Number(id)
  const validId = Boolean(id) && Number.isInteger(installationId) && installationId > 0

  const [installation, setInstallation] = useState<InstallationDetails | null>(null)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  // The schedule field is filled from the server on the first load and after saving,
  // so reloading after other actions never overwrites what you are typing
  const syncScheduleRef = useRef(true)
  const [scheduledAt, setScheduledAt] = useState('')

  const [availableItems, setAvailableItems] = useState<AvailableInstallationItem[] | null>(null)
  const [itemsError, setItemsError] = useState('')
  const [itemsReload, setItemsReload] = useState(0)
  const [selectedReservations, setSelectedReservations] = useState<number[]>([])

  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useState('')
  const [assignSuccess, setAssignSuccess] = useState('')

  const [savingSchedule, setSavingSchedule] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [scheduleSuccess, setScheduleSuccess] = useState('')

  const [confirm, setConfirm] = useState<'start' | 'complete' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  useEffect(() => {
    syncScheduleRef.current = true
  }, [installationId])

  useEffect(() => {
    if (!validId) return

    let cancelled = false

    async function loadInstallation() {
      try {
        setError('')
        setNotFound(false)

        const response = await getAdminInstallationById(installationId)
        if (cancelled) return

        setInstallation(response.data)

        if (syncScheduleRef.current) {
          setScheduledAt(toDateTimeLocal(response.data.scheduled_at))
          syncScheduleRef.current = false
        }
      } catch (err) {
        if (cancelled) return

        if (isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true)
        } else {
          setError('Unable to load installation details.')
        }
      }
    }

    void loadInstallation()
    return () => {
      cancelled = true
    }
  }, [installationId, validId, reloadKey])

  function refresh(syncSchedule = false) {
    syncScheduleRef.current = syncSchedule
    setReloadKey((key) => key + 1)
  }

  // Only what the lookup really depends on, so it does not re-run after every action
  const orderId = installation?.order_id
  const deliveryId = installation?.delivery_id
  const itemsKey = installation?.items.map((item) => item.reservation_id).join(',') ?? ''

  const loadAvailableItems = useCallback(
    async (isCancelled: () => boolean) => {
      if (!installation) return

      try {
        setItemsError('')

        // Get all installations.
        const installationsResponse = await getAdminInstallations()

        // Find other installations belonging to this order.
        const otherInstallations = installationsResponse.data.filter(
          (item) => item.order_id === installation.order_id && item.id !== installation.id
        )

        // Get the details of those installations.
        const otherInstallationDetails = await Promise.all(
          otherInstallations.map((item) => getAdminInstallationById(item.id))
        )

        // Collect reservations already assigned elsewhere.
        const assignedReservationIds = new Set<number>(
          installation.items.map((item) => item.reservation_id)
        )

        otherInstallationDetails.forEach((response) => {
          response.data.items.forEach((item) => {
            assignedReservationIds.add(item.reservation_id)
          })
        })

        // Load deliveries belonging to this order.
        const deliveriesResponse = await getAdminDeliveries()

        const relevantDeliveries = deliveriesResponse.data.filter(
          (delivery) =>
            delivery.order_id === installation.order_id &&
            (installation.delivery_id === null || delivery.id === installation.delivery_id)
        )

        const deliveryDetails = await Promise.all(
          relevantDeliveries.map((delivery) => getAdminDeliveryById(delivery.id))
        )

        // Keep only delivered machines not assigned to any installation.
        const candidates: AvailableInstallationItem[] = []

        deliveryDetails.forEach((response, index) => {
          const delivery = relevantDeliveries[index]

          response.data.items.forEach((item: AdminDeliveryItem) => {
            if (item.status !== 'delivered' || assignedReservationIds.has(item.reservation_id)) {
              return
            }

            candidates.push({
              reservation_id: item.reservation_id,
              serial_number: item.serial_number,
              machine_model_id: item.machine_model_id,
              delivery_number: delivery.delivery_number,
              delivered_at: item.delivered_at,
            })
          })
        })

        if (isCancelled()) return

        setAvailableItems(candidates)
        setSelectedReservations([])
      } catch {
        if (!isCancelled()) setItemsError('Unable to load available delivered machines.')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orderId, deliveryId, itemsKey]
  )

  useEffect(() => {
    if (!installation || installation.status !== 'pending') return

    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) void loadAvailableItems(() => cancelled)
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAvailableItems, installation?.status, itemsReload])

  function toggleReservation(reservationId: number) {
    setSelectedReservations((current) =>
      current.includes(reservationId)
        ? current.filter((item) => item !== reservationId)
        : [...current, reservationId]
    )
  }

  function toggleAll() {
    if (!availableItems) return

    setSelectedReservations((current) =>
      current.length === availableItems.length ? [] : availableItems.map((item) => item.reservation_id)
    )
  }

  async function handleAssignItems() {
    if (!installation || selectedReservations.length === 0) return

    try {
      setAssigning(true)
      setAssignError('')
      setAssignSuccess('')

      await assignInstallationItems(installation.id, {
        reservation_ids: selectedReservations,
      })

      setSelectedReservations([])
      setAssignSuccess('Machines assigned successfully.')
      refresh()
    } catch (err) {
      setAssignError(
        getApiErrorMessage(
          err,
          'Unable to assign machines. Make sure they are delivered and not assigned to another installation.'
        )
      )
    } finally {
      setAssigning(false)
    }
  }

  async function handleSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!installation) return

    if (!scheduledAt) {
      setScheduleError('Please select an installation date and time.')
      return
    }

    try {
      setSavingSchedule(true)
      setScheduleError('')
      setScheduleSuccess('')

      await updateInstallationSchedule(installation.id, {
        scheduled_at: new Date(scheduledAt).toISOString(),
      })

      setScheduleSuccess('Installation schedule saved.')
      refresh(true)
    } catch (err) {
      setScheduleError(getApiErrorMessage(err, 'Unable to update installation schedule.'))
    } finally {
      setSavingSchedule(false)
    }
  }

  async function handleConfirm() {
    if (!installation || !confirm) return

    try {
      setConfirming(true)
      setConfirmError(null)

      if (confirm === 'start') {
        await startInstallation(installation.id)
      } else {
        await completeInstallation(installation.id)
      }

      setConfirm(null)
      refresh()
    } catch (err) {
      setConfirmError(
        getApiErrorMessage(
          err,
          confirm === 'start'
            ? 'Unable to start installation. Make sure it is scheduled and has assigned machines.'
            : 'Unable to complete installation. Make sure it is in progress and has assigned machines.'
        )
      )
    } finally {
      setConfirming(false)
    }
  }

  const backLink = (
    <Link
      to="/admin/installations"
      className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted transition-colors hover:text-accent"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Installations
    </Link>
  )

  const current = installation && installation.id === installationId ? installation : null
  const loading = validId && !current && !error && !notFound
  const showSkeleton = useDelayedVisible(loading)

  if (!validId || notFound) {
    return (
      <div>
        {backLink}
        <EmptyState
          as="h2"
          className="mt-6"
          icon={<Wrench className="h-7 w-7" aria-hidden="true" />}
          title="Installation not found"
          message="This installation does not exist or has been removed."
          action={
            <Link to="/admin/installations" className={buttonStyles()}>
              Back to installations
            </Link>
          }
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div role="status" aria-label="Loading installation" className="min-h-[32rem]">
        {backLink}
        {showSkeleton && (
          <>
            <Skeleton className="mt-6 h-9 w-72" />
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-64 rounded-xl" />
              </div>
              <Skeleton className="h-72 rounded-xl" />
            </div>
          </>
        )}
      </div>
    )
  }

  if (!current) {
    return (
      <div>
        {backLink}
        <ErrorMessage
          className="mt-6"
          title="Unable to load installation"
          message={error || 'Installation not found.'}
          onRetry={() => refresh(true)}
        />
      </div>
    )
  }

  const canAssign = current.status === 'pending'
  const canSchedule = ['pending', 'scheduled'].includes(current.status)
  const canStart = current.status === 'scheduled'
  const canComplete = current.status === 'in_progress'

  const progress = getInstallationProgress(current.status)
  const statusInfo = getRecordStatus(current.status)

  const placeLine = [current.city, current.district, current.province].filter(Boolean).join(', ')

  const allSelected =
    availableItems !== null &&
    availableItems.length > 0 &&
    selectedReservations.length === availableItems.length

  const nextHint =
    current.status === 'pending'
      ? current.items.length === 0
        ? 'Assign the delivered machines below, then schedule the technician visit.'
        : 'Schedule the technician visit to continue.'
      : current.status === 'scheduled'
        ? 'Start the installation when the technician arrives at the site.'
        : current.status === 'in_progress'
          ? 'Mark the installation completed once every assigned machine is installed.'
          : ''

  return (
    <div>
      {backLink}

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-fg-muted">Installation</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Installation #{current.id}
            </h1>
            <InstallationStatusBadge status={current.status} />
          </div>
          <p className="mt-1 text-sm text-fg-muted">
            For order{' '}
            <Link to={`/admin/orders/${current.order_id}`} className="font-mono text-accent hover:underline">
              {current.order_number}
            </Link>
            {current.delivery_number && (
              <>
                {' '}
                · Delivery <span className="font-mono">{current.delivery_number}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canStart && (
            <Button
              onClick={() => {
                setConfirmError(null)
                setConfirm('start')
              }}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start installation
            </Button>
          )}

          {canComplete && (
            <Button
              onClick={() => {
                setConfirmError(null)
                setConfirm('complete')
              }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Complete installation
            </Button>
          )}
        </div>
      </div>

      {error && (
        <ErrorMessage
          className="mt-6"
          title="Unable to refresh the installation"
          message={error}
          onRetry={() => refresh()}
        />
      )}

      {nextHint && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-xl border border-line bg-card p-4 text-sm text-fg-muted"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <p>{nextHint}</p>
        </div>
      )}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <section
            aria-label="Installation progress"
            className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
          >
            {progress === null ? (
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-fg-muted" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-fg">{statusInfo.label}</p>
                  <p className="mt-1 text-sm text-fg-muted">This installation is no longer active.</p>
                </div>
              </div>
            ) : (
              <ProgressSteps steps={installationSteps} current={progress} label="Installation progress" />
            )}
          </section>

          <section
            aria-labelledby="assigned-heading"
            className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="assigned-heading" className="font-semibold text-fg">
                  Assigned machines
                </h2>
                <p className="text-sm text-fg-muted">Machines already assigned to this installation.</p>
              </div>
            </div>

            <div className="mt-5">
              {current.items.length === 0 ? (
                <p className="rounded-lg bg-surface-alt p-4 text-sm text-fg-muted">
                  No machines assigned yet.
                </p>
              ) : (
                <RecordTable
                  caption="Assigned machines"
                  columns={assignedColumns}
                  rows={current.items}
                  getKey={(item) => item.id}
                />
              )}
            </div>
          </section>

          {canAssign && (
            <section
              aria-labelledby="assign-heading"
              className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                  <PackagePlus className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="assign-heading" className="font-semibold text-fg">
                    Assign delivered machines
                  </h2>
                  <p className="mt-0.5 text-sm text-fg-muted">
                    Select delivered machines belonging to this order. A machine can only be assigned to one
                    installation.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                {availableItems === null && !itemsError && (
                  <div role="status" aria-label="Loading delivered machines">
                    <Skeleton className="h-32 rounded-lg" />
                  </div>
                )}

                {itemsError && availableItems === null && (
                  <ErrorMessage
                    title="Unable to load delivered machines"
                    message={itemsError}
                    onRetry={() => setItemsReload((key) => key + 1)}
                  />
                )}

                {availableItems !== null && availableItems.length === 0 && (
                  <p className="rounded-lg bg-surface-alt p-4 text-sm text-fg-muted">
                    No unassigned delivered machines are available for this installation.
                  </p>
                )}

                {availableItems !== null && availableItems.length > 0 && (
                  <div className="overflow-hidden rounded-lg border border-line">
                    <label className="flex cursor-pointer items-center gap-4 border-b border-line bg-surface-alt px-4 py-3 text-sm font-medium text-fg">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        className="h-4 w-4 shrink-0 accent-brand-red"
                      />
                      Select all ({availableItems.length})
                    </label>

                    <ul className="divide-y divide-line">
                      {availableItems.map((item) => {
                        const checked = selectedReservations.includes(item.reservation_id)

                        return (
                          <li key={item.reservation_id}>
                            <label
                              className={`flex cursor-pointer items-center gap-4 px-4 py-3 transition-colors hover:bg-hover/60 ${
                                checked ? 'bg-brand-red/5' : ''
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleReservation(item.reservation_id)}
                                className="h-4 w-4 shrink-0 accent-brand-red"
                              />

                              <span className="min-w-0 flex-1">
                                <span className="block font-mono text-sm font-semibold text-fg">
                                  {item.serial_number}
                                </span>
                                <span className="block text-xs text-fg-muted">
                                  Model ID {item.machine_model_id}
                                </span>
                              </span>

                              <span className="hidden text-xs text-fg-muted sm:inline">
                                {item.delivery_number}
                              </span>
                            </label>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {assignError && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
                  >
                    {assignError}
                  </p>
                )}

                {assignSuccess && (
                  <p
                    role="status"
                    className="mt-4 flex items-center gap-2 rounded-lg border border-success-line bg-success-bg px-4 py-3 text-sm text-success"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {assignSuccess}
                  </p>
                )}

                {availableItems !== null && availableItems.length > 0 && (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-fg-muted" aria-live="polite">
                      <span className="font-semibold text-fg">{selectedReservations.length}</span>{' '}
                      {selectedReservations.length === 1 ? 'machine' : 'machines'} selected
                    </p>

                    <Button
                      onClick={() => void handleAssignItems()}
                      loading={assigning}
                      loadingText="Assigning..."
                      disabled={selectedReservations.length === 0}
                    >
                      Assign selected machines
                    </Button>
                  </div>
                )}
              </div>
            </section>
          )}

          {canSchedule && (
            <section
              aria-labelledby="schedule-heading"
              className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="schedule-heading" className="font-semibold text-fg">
                    Schedule installation
                  </h2>
                  <p className="mt-0.5 text-sm text-fg-muted">
                    Choose when the technician should visit the customer. Times use this browser's time
                    zone.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSchedule} className="mt-6 space-y-5">
                <div className="max-w-md">
                  <Input
                    label="Installation date and time"
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(event) => {
                      setScheduleSuccess('')
                      setScheduledAt(event.target.value)
                    }}
                  />
                </div>

                {scheduleError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
                  >
                    {scheduleError}
                  </p>
                )}

                {scheduleSuccess && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-success-line bg-success-bg px-4 py-3 text-sm text-success"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {scheduleSuccess}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={savingSchedule}
                    loadingText="Saving..."
                    disabled={!scheduledAt}
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save schedule
                  </Button>
                </div>
              </form>
            </section>
          )}
        </div>

        {/* Side column */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          <section
            aria-labelledby="info-heading"
            className="rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm"
          >
            <h2 id="info-heading" className="text-sm font-semibold text-fg">
              Installation information
            </h2>

            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-fg-muted">Location</dt>
                  <dd className="font-medium leading-6 text-fg">
                    {current.address_line || 'Address not provided'}
                    <br />
                    {placeLine}
                    <br />
                    {current.country}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <div>
                  <dt className="text-fg-muted">Assigned installer</dt>
                  <dd className="font-medium text-fg">{current.assigned_to_name || 'Not assigned'}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <div>
                  <dt className="text-fg-muted">Scheduled</dt>
                  <dd className="font-medium text-fg">
                    {current.scheduled_at ? formatDateTime(current.scheduled_at) : 'Not scheduled yet'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <div>
                  <dt className="text-fg-muted">Machines assigned</dt>
                  <dd className="font-medium tabular-nums text-fg">{current.items.length}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <div>
                  <dt className="text-fg-muted">Completed</dt>
                  <dd className="font-medium text-fg">
                    {current.completed_at ? formatDateTime(current.completed_at) : 'Not completed yet'}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {current.notes && (
            <section
              aria-labelledby="notes-heading"
              className="rounded-xl border border-line bg-card p-5 shadow-sm"
            >
              <h2 id="notes-heading" className="flex items-center gap-2 text-sm font-semibold text-fg">
                <StickyNote className="h-4 w-4 text-accent" aria-hidden="true" />
                Installation notes
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-fg-muted">{current.notes}</p>
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirm === 'start'}
        title="Start this installation?"
        description="The installation will be marked as in progress. Machines can no longer be assigned after this."
        confirmLabel="Start installation"
        loadingLabel="Starting..."
        loading={confirming}
        error={confirmError}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirm(null)}
      />

      <ConfirmDialog
        open={confirm === 'complete'}
        title="Mark this installation as completed?"
        description="Confirm that all assigned machines have been installed at the customer's site."
        confirmLabel="Mark completed"
        loadingLabel="Completing..."
        loading={confirming}
        error={confirmError}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}
