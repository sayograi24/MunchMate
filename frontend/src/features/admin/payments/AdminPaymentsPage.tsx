import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  RefreshCw,
  SearchX,
  Wallet,
  XCircle,
} from 'lucide-react'

import Button from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Skeleton from '../../../components/ui/Skeleton'
import SummaryCard from '../../../components/ui/SummaryCard'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getAdminPayments } from '../../../services/api/payment.api'
import { formatPaisa } from '../../../utils/quotationFormatters'
import { usePageTitle } from '../../../utils/usePageTitle'

import type { AdminPayment } from './types/payment.types'

import PaymentFilters from './components/PaymentFilters'
import PaymentsTable from './components/PaymentsTable'
import {
  hasUncertainQr,
  paymentStatusFilters,
  type PaymentStatusFilter,
  type ProviderFilter,
} from './paymentStatus'

export default function AdminPaymentsPage() {
  usePageTitle('Payments')

  // null means "not loaded yet"
  const [payments, setPayments] = useState<AdminPayment[] | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<PaymentStatusFilter>('all')
  const [provider, setProvider] = useState<ProviderFilter>('all')

  const loadPayments = useCallback(async () => {
    try {
      setError('')

      const response = await getAdminPayments()
      setPayments(response.payments)
    } catch {
      setError('Unable to load payments. Please try again.')
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    return scheduleLoad(loadPayments)
  }, [loadPayments])

  function reload() {
    setRefreshing(true)
    void loadPayments()
  }

  function clearFilters() {
    setSearch('')
    setStatus('all')
    setProvider('all')
  }

  // Search and provider first, so the status chip counts follow them
  const base = useMemo(() => {
    const term = search.toLowerCase().trim()

    return (payments ?? []).filter((payment) => {
      const matchesSearch =
        !term ||
        String(payment.id).includes(term) ||
        payment.order_number.toLowerCase().includes(term) ||
        payment.customer_name.toLowerCase().includes(term) ||
        (payment.customer_email ?? '').toLowerCase().includes(term) ||
        (payment.provider_reference ?? '').toLowerCase().includes(term) ||
        (payment.provider_transaction_id ?? '').toLowerCase().includes(term)

      const matchesProvider = provider === 'all' || payment.provider === provider

      return matchesSearch && matchesProvider
    })
  }, [payments, search, provider])

  const filtered = useMemo(
    () => (status === 'all' ? base : base.filter((payment) => payment.status === status)),
    [base, status]
  )

  const counts = useMemo(
    () =>
      Object.fromEntries(
        paymentStatusFilters.map((filter) => [
          filter,
          filter === 'all' ? base.length : base.filter((payment) => payment.status === filter).length,
        ])
      ) as Record<PaymentStatusFilter, number>,
    [base]
  )

  const all = payments ?? []
  const successful = all.filter((payment) => payment.status === 'successful')
  const pending = all.filter((payment) => payment.status === 'pending')
  const unsuccessful = all.filter((payment) => payment.status === 'failed' || payment.status === 'expired')
  const uncertain = all.filter(hasUncertainQr)

  const collected = successful.reduce((total, payment) => total + payment.amount_paisa, 0)

  const loading = payments === null && !error
  const showSkeleton = useDelayedVisible(loading)

  function toggleStatus(next: PaymentStatusFilter) {
    setStatus(status === next ? 'all' : next)
  }

  return (
    <div>
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Payments</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Monitor customer payment attempts and transaction records.
          </p>
        </div>

        <Button variant="secondary" onClick={reload} disabled={refreshing || loading} className="w-fit">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {loading && (
          <div role="status" aria-label="Loading payments" className="min-h-[32rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <Skeleton className="h-28 rounded-xl" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((n) => (
                    <Skeleton key={n} className="h-24 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {!loading && error && payments === null && (
          <ErrorMessage title="Unable to load payments" message={error} onRetry={reload} />
        )}

        {payments !== null && (
          <>
            {error && <ErrorMessage title="Unable to refresh payments" message={error} onRetry={reload} />}

            {/* Collected */}
            <section
              aria-labelledby="collected-heading"
              className="flex items-center gap-4 rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm sm:p-6"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-success-bg text-success">
                <Wallet className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 id="collected-heading" className="text-sm text-fg-muted">
                  Collected in the records shown
                </h2>
                <p className="text-3xl font-extrabold tabular-nums text-fg">{formatPaisa(collected)}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  From the latest 100 payment records returned by the API. This is a quick guide, not an
                  accounting total.
                </p>
              </div>
            </section>

            <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard label="Total payments" value={payments.length} icon={CreditCard} />
              <SummaryCard
                label="Successful"
                value={successful.length}
                icon={CheckCircle2}
                tone="success"
                active={status === 'successful'}
                onClick={() => toggleStatus('successful')}
              />
              <SummaryCard
                label="Pending"
                value={pending.length}
                icon={Clock}
                active={status === 'pending'}
                onClick={() => toggleStatus('pending')}
              />
              <SummaryCard label="Failed or expired" value={unsuccessful.length} icon={XCircle} tone="muted" />
            </section>

            {uncertain.length > 0 && (
              <div
                role="status"
                className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    {uncertain.length} Fonepay {uncertain.length === 1 ? 'payment is' : 'payments are'}{' '}
                    pending with an uncertain QR state. The QR may or may not exist at Fonepay, so check the
                    Fonepay portal for its reference before changing anything.
                  </p>
                </div>

                <Button variant="secondary" size="sm" onClick={() => setStatus('pending')}>
                  Show pending
                </Button>
              </div>
            )}

            {payments.length === 0 ? (
              <EmptyState
                as="h2"
                icon={<CreditCard className="h-7 w-7" aria-hidden="true" />}
                title="No payments yet"
                message="Historical records are retained here. Online checkout is disabled."
              />
            ) : (
              <>
                <PaymentFilters
                  search={search}
                  status={status}
                  provider={provider}
                  counts={counts}
                  onSearchChange={setSearch}
                  onStatusChange={setStatus}
                  onProviderChange={setProvider}
                  onClear={clearFilters}
                />

                <p className="text-sm text-fg-muted" aria-live="polite">
                  Showing <span className="font-semibold text-fg">{filtered.length}</span> of {payments.length}{' '}
                  payments. The API currently returns the latest 100 records.
                </p>

                {filtered.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No payments found"
                    message="Try a different search word, status or provider."
                    action={
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <PaymentsTable payments={filtered} />
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
