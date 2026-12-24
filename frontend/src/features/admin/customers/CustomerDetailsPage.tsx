import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Truck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

import Avatar from '../../../components/ui/Avatar'
import { buttonStyles } from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import RecordTable, { type RecordColumn } from '../../../components/ui/RecordTable'
import Skeleton from '../../../components/ui/Skeleton'
import StatusBadge from '../../../components/ui/StatusBadge'
import SummaryCard from '../../../components/ui/SummaryCard'
import Tabs, { type TabItem } from '../../../components/ui/Tabs'

import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getApiErrorMessage } from '../../../utils/getApiErrorMessage'
import { formatDate } from '../../../utils/formatDate'
import { formatNpr } from '../../../utils/formatPrice'
import { getRecordStatus } from '../../../utils/recordStatus'
import { usePageTitle } from '../../../utils/usePageTitle';
import { getAdminCustomerById } from '../../../services/api/customers.api'

import type { AdminCustomerDetails } from './types/customer.types'
import { AccountBadge, CustomerTypePill } from './components/CustomerBadges'

type TabKey = 'enquiries' | 'quotations' | 'orders' | 'deliveries'

type EnquiryRow = AdminCustomerDetails['enquiries'][number]
type QuotationRow = AdminCustomerDetails['quotations'][number]
type OrderRow = AdminCustomerDetails['orders'][number]
type DeliveryRow = AdminCustomerDetails['deliveries'][number]

const date = (value: string | null) => (value ? formatDate(value) : '—')

function RecordStatus({ status }: { status: string }) {
  const { label, tone } = getRecordStatus(status)
  return <StatusBadge tone={tone}>{label}</StatusBadge>
}

const enquiryColumns: RecordColumn<EnquiryRow>[] = [
  { key: 'number', header: 'Enquiry', render: (r) => <span className="font-mono">{r.enquiry_number}</span> },
  { key: 'status', header: 'Status', render: (r) => <RecordStatus status={r.status} /> },
  { key: 'created', header: 'Created', render: (r) => date(r.created_at) },
]

const quotationColumns: RecordColumn<QuotationRow>[] = [
  { key: 'number', header: 'Quotation', render: (r) => <span className="font-mono">{r.quotation_number}</span> },
  { key: 'version', header: 'Version', render: (r) => `v${r.version_number}` },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    render: (r) => <span className="font-medium text-fg">{formatNpr(r.total_amount_paisa)}</span>,
  },
  { key: 'status', header: 'Status', render: (r) => <RecordStatus status={r.status} /> },
  { key: 'created', header: 'Created', render: (r) => date(r.created_at) },
]

const orderColumns: RecordColumn<OrderRow>[] = [
  { key: 'number', header: 'Order', render: (r) => <span className="font-mono">{r.order_number}</span> },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    render: (r) => <span className="font-medium text-fg">{formatNpr(r.total_amount_paisa)}</span>,
  },
  { key: 'status', header: 'Status', render: (r) => <RecordStatus status={r.status} /> },
  { key: 'payment', header: 'Payment', render: (r) => <RecordStatus status={r.payment_status} /> },
  { key: 'fulfillment', header: 'Fulfilment', render: (r) => <RecordStatus status={r.fulfillment_status} /> },
  { key: 'created', header: 'Created', render: (r) => date(r.created_at) },
]

const deliveryColumns: RecordColumn<DeliveryRow>[] = [
  { key: 'number', header: 'Delivery', render: (r) => <span className="font-mono">{r.delivery_number}</span> },
  { key: 'order', header: 'Order', render: (r) => <span className="font-mono">{r.order_number}</span> },
  { key: 'status', header: 'Status', render: (r) => <RecordStatus status={r.status} /> },
  {
    key: 'tracking',
    header: 'Tracking',
    render: (r) => <span className="break-all font-mono text-xs">{r.tracking_reference || '—'}</span>,
  },
  { key: 'scheduled', header: 'Scheduled', render: (r) => date(r.scheduled_at) },
  { key: 'delivered', header: 'Delivered', render: (r) => date(r.delivered_at) },
]

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-fg-muted">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-fg">{children}</dd>
      </div>
    </div>
  )
}

function CustomerDetailsPage() {
  usePageTitle("Customer details");
  const { id } = useParams()

  const [customer, setCustomer] = useState<AdminCustomerDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<TabKey>('enquiries')

  const tabsRef = useRef<HTMLElement>(null)

  const loadCustomer = useCallback(async () => {
    const customerId = Number(id)

    if (!id || !Number.isSafeInteger(customerId) || customerId <= 0) {
      setError('Invalid customer ID.')
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await getAdminCustomerById(customerId)
      setCustomer(response.customer)
    } catch (error) {
      setError(getApiErrorMessage(error, 'Unable to load customer details. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    return scheduleLoad(loadCustomer)
  }, [loadCustomer])

  const showSkeleton = useDelayedVisible(isLoading)

  // Used by the overview cards: switch tab, then bring the records into view
  function selectTab(next: TabKey) {
    setTab(next)

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    tabsRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const backLink = (
    <Link
      to="/admin/customers"
      className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted transition-colors hover:text-accent"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Customers
    </Link>
  )

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading customer details" className="min-h-[32rem]">
        {backLink}
        {showSkeleton && (
          <div className="mt-6 space-y-6">
            <Skeleton className="h-32 rounded-xl" />
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[0, 1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-24 rounded-xl" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              <Skeleton className="h-80 rounded-xl lg:col-span-2" />
              <Skeleton className="h-80 rounded-xl" />
            </div>
          </div>
        )}
      </div>
    )
  }

  if (error || !customer) {
    return (
      <div>
        {backLink}
        <ErrorMessage
          className="mt-6"
          title="Unable to load customer"
          message={error || 'Customer not found.'}
          onRetry={() => void loadCustomer()}
        />
      </div>
    )
  }

  const isCompany = customer.customer_type === 'company'

  const tabItems: TabItem[] = [
    { id: 'enquiries', label: 'Enquiries', count: customer.enquiries.length, icon: ClipboardList },
    { id: 'quotations', label: 'Quotations', count: customer.quotations.length, icon: FileText },
    { id: 'orders', label: 'Orders', count: customer.orders.length, icon: ShoppingBag },
    { id: 'deliveries', label: 'Deliveries', count: customer.deliveries.length, icon: Truck },
  ]

  return (
    <div>
      {backLink}

      {/* Header */}
      <section
        aria-label="Customer"
        className="mt-4 rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={customer.name} size="lg" />

            <div className="min-w-0">
              <p className="text-sm text-fg-muted">Customer #{customer.id}</p>
              <h1 className="break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
                {customer.name}
              </h1>
              {isCompany && customer.company_name && (
                <p className="text-sm text-fg-muted">{customer.company_name}</p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <CustomerTypePill type={customer.customer_type} />
                <AccountBadge status={customer.account_is_active} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${customer.email}`}
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email
            </a>

            {customer.phone && (
              <a
                href={`tel:${customer.phone.replace(/\s/g, '')}`}
                className={buttonStyles({ variant: 'secondary', size: 'sm' })}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Overview: each card jumps to its tab */}
      <section aria-label="Activity overview" className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
        <SummaryCard
          label="Enquiries"
          value={customer.activity.total_enquiries}
          icon={ClipboardList}
          active={tab === 'enquiries'}
          onClick={() => selectTab('enquiries')}
        />
        <SummaryCard
          label="Quotations"
          value={customer.activity.total_quotations}
          icon={FileText}
          active={tab === 'quotations'}
          onClick={() => selectTab('quotations')}
        />
        <SummaryCard
          label="Orders"
          value={customer.activity.total_orders}
          icon={ShoppingBag}
          active={tab === 'orders'}
          onClick={() => selectTab('orders')}
        />
        <SummaryCard
          label="Deliveries"
          value={customer.activity.total_deliveries}
          icon={Truck}
          active={tab === 'deliveries'}
          onClick={() => selectTab('deliveries')}
        />
      </section>

      <div className="mt-6 grid w-full min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Main column: records */}
        <section
          ref={tabsRef}
          aria-label="Customer records"
          className="min-w-0 max-w-full scroll-mt-24 rounded-xl border border-line bg-card shadow-sm lg:col-span-2"
        >
          <Tabs
            label="Customer records"
            idPrefix="customer"
            items={tabItems}
            value={tab}
            onChange={(next) => setTab(next as TabKey)}
          />

          <div
            role="tabpanel"
            id={`customer-panel-${tab}`}
            aria-labelledby={`customer-tab-${tab}`}
            tabIndex={0}
            className="min-w-0 max-w-full p-3 focus:outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-red sm:p-5"
          >
            {tab === 'enquiries' &&
              (customer.enquiries.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList className="h-7 w-7" aria-hidden="true" />}
                  title="No enquiries yet"
                  message="This customer has not submitted any enquiries."
                />
              ) : (
                <div className="w-full min-w-0 max-w-full overflow-x-auto">
                  <RecordTable
                    caption="Enquiries"
                    columns={enquiryColumns}
                    rows={customer.enquiries}
                    getKey={(row) => row.id}
                  />
                </div>
              ))}

            {tab === 'quotations' &&
              (customer.quotations.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-7 w-7" aria-hidden="true" />}
                  title="No quotations yet"
                  message="No quotations have been created for this customer."
                />
              ) : (
                <div className="w-full min-w-0 max-w-full overflow-x-auto">
                  <RecordTable
                    caption="Quotations"
                    columns={quotationColumns}
                    rows={customer.quotations}
                    getKey={(row) => row.id}
                  />
                </div>
              ))}

            {tab === 'orders' &&
              (customer.orders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingBag className="h-7 w-7" aria-hidden="true" />}
                  title="No orders yet"
                  message="This customer has not placed any orders."
                />
              ) : (
                <div className="w-full min-w-0 max-w-full overflow-x-auto">
                  <RecordTable
                    caption="Orders"
                    columns={orderColumns}
                    rows={customer.orders}
                    getKey={(row) => row.id}
                  />
                </div>
              ))}
            
            {tab === 'deliveries' &&
              (customer.deliveries.length === 0 ? (
                <EmptyState
                  icon={<Truck className="h-7 w-7" aria-hidden="true" />}
                  title="No deliveries yet"
                  message="No deliveries have been created for this customer."
                />
              ) : (
                <div className="w-full min-w-0 max-w-full overflow-x-auto">
                  <RecordTable
                    caption="Deliveries"
                    columns={deliveryColumns}
                    rows={customer.deliveries}
                    getKey={(row) => row.id}
                  />
                </div>
              ))}
          </div>
        </section>

        {/* Side column: details */}
        <aside className="min-w-0 space-y-6">
          <section
            aria-labelledby="contact-heading"
            className="min-w-0 rounded-xl border border-line bg-card p-5 shadow-sm sm:p-5"
          >
            <h2 id="contact-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold text-fg">
              {isCompany ? (
                <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
              ) : (
                <UserRound className="h-4 w-4 text-accent" aria-hidden="true" />
              )}
              Contact details
            </h2>

            <dl className="divide-y divide-line">
              <InfoRow icon={Mail} label="Email address">
                <a href={`mailto:${customer.email}`} className="break-all text-accent hover:underline">
                  {customer.email}
                </a>
              </InfoRow>

              <InfoRow icon={Phone} label="Phone number">
                {customer.phone ? (
                  <a
                    href={`tel:${customer.phone.replace(/\s/g, '')}`}
                    className="break-words text-accent hover:underline"
                  >
                    {customer.phone}
                  </a>
                ) : (
                  'Not provided'
                )}
              </InfoRow>

              {isCompany && (
                <InfoRow icon={Building2} label="Company">
                  {customer.company_name || 'Not provided'}
                </InfoRow>
              )}

              <InfoRow icon={CalendarDays} label="Registered">
                {date(customer.created_at)}
              </InfoRow>
            </dl>
          </section>

          <section
            aria-labelledby="addresses-heading"
            className="min-w-0 rounded-xl border border-line bg-card p-5 shadow-sm sm:p-5"
          >
            <h2 id="addresses-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold text-fg">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              Saved addresses
              <span className="rounded-full bg-hover px-2 py-0.5 text-xs font-medium tabular-nums text-fg-muted">
                {customer.addresses.length}
              </span>
            </h2>

            {customer.addresses.length === 0 ? (
              <p className="text-sm text-fg-muted">This customer has not added an address yet.</p>
            ) : (
              <ul className="space-y-3">
                {customer.addresses.map((address) => (
                  <li key={address.id} className="rounded-lg bg-surface-alt p-3">
                    <p className="text-xs font-semibold capitalize text-fg-muted">
                      {address.address_type.replaceAll('_', ' ')}
                    </p>
                    <p className="mt-1 break-words text-sm leading-6 text-fg [overflow-wrap:anywhere]">
                      {address.address_line}
                      <br />
                      {address.city}
                      {address.district ? `, ${address.district}` : ''}
                      {address.province ? `, ${address.province}` : ''}
                      <br />
                      {address.country}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="account-heading"
            className="min-w-0 rounded-xl border border-line bg-card p-5 shadow-sm sm:p-5"
          >
            <h2 id="account-heading" className="mb-4 text-sm font-semibold text-fg">
              Account
            </h2>

            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-fg-muted">Login status</dt>
                <dd className="mt-1">
                  <AccountBadge status={customer.account_is_active} />
                </dd>
              </div>

              <div>
                <dt className="text-xs text-fg-muted">Login account ID</dt>
                <dd className="mt-0.5 font-medium text-fg">
                  {customer.user_id ?? 'No linked account'}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-fg-muted">Last updated</dt>
                <dd className="mt-0.5 font-medium text-fg">{date(customer.updated_at)}</dd>
              </div>
            </dl>

            <p className="mt-4 border-t border-line pt-4 text-xs leading-5 text-fg-muted">
              Account information is shown for reference. Login access cannot be changed from this
              page.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default CustomerDetailsPage
