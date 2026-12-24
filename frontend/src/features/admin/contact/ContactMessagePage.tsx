import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCheck,
  Inbox,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  SearchX,
  Send,
} from 'lucide-react'

import Avatar from '../../../components/ui/Avatar'
import Button, { buttonStyles } from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import FilterChips from '../../../components/ui/FilterChips'
import Skeleton from '../../../components/ui/Skeleton'
import StatusBadge, { type StatusTone } from '../../../components/ui/StatusBadge'
import SummaryCard from '../../../components/ui/SummaryCard'
import { fieldClass } from '../../../components/ui/fieldStyles'
import { siteInfo } from '../../../config/site'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { formatDate, formatDateTime } from '../../../utils/formatDate'
import { usePageTitle } from '../../../utils/usePageTitle'

import {
  getContactMessages,
  getContactMessageById,
  updateContactMessageStatus,
  type ContactMessage,
  type ContactMessageStatus,
} from '../../../services/api/contact.api'

type Filter = 'all' | ContactMessageStatus

const filterLabels: Record<Filter, string> = {
  all: 'All',
  new: 'New',
  read: 'Read',
  replied: 'Replied',
  archived: 'Archived',
}

const filters = Object.keys(filterLabels) as Filter[]

const statusInfo: Record<ContactMessageStatus, { label: string; tone: StatusTone }> = {
  new: { label: 'New', tone: 'accent' },
  read: { label: 'Read', tone: 'neutral' },
  replied: { label: 'Replied', tone: 'success' },
  archived: { label: 'Archived', tone: 'warning' },
}

function emailInfo(status: string): { label: string; tone: StatusTone } {
  const text = status.replaceAll('_', ' ')
  const label = text.charAt(0).toUpperCase() + text.slice(1)
  const lower = status.toLowerCase()

  if (lower.includes('fail') || lower.includes('error')) return { label, tone: 'danger' }
  if (lower === 'sent') return { label, tone: 'success' }

  return { label, tone: 'neutral' }
}

function InboxItem({
  message,
  selected,
  onOpen,
}: {
  message: ContactMessage
  selected: boolean
  onOpen: (message: ContactMessage) => void
}) {
  const isNew = message.status === 'new'
  const status = statusInfo[message.status]

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(message)}
        aria-current={selected}
        className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-hover/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-red ${
          selected ? 'bg-brand-red/5' : ''
        }`}
      >
        <Avatar name={message.name} />

        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className={`truncate text-sm text-fg ${isNew ? 'font-bold' : 'font-medium'}`}>
              {message.name}
            </span>

            <span className="flex shrink-0 items-center gap-2">
              {isNew ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-brand-red" aria-hidden="true" />
                  <span className="sr-only">New message</span>
                </>
              ) : (
                (message.status === 'replied' || message.status === 'archived') && (
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                )
              )}
            </span>
          </span>

          <span className="mt-0.5 block truncate text-xs text-fg-muted">{message.email}</span>

          <span className="mt-2 line-clamp-2 block text-sm text-fg-muted">{message.message}</span>

          <span className="mt-2 block text-xs text-fg-muted">{formatDate(message.created_at)}</span>
        </span>
      </button>
    </li>
  )
}

function MessageDetail({
  message,
  loading,
  updating,
  error,
  onBack,
  onChange,
}: {
  message: ContactMessage
  loading: boolean
  updating: boolean
  error: string
  onBack: () => void
  onChange: (status: ContactMessageStatus) => void
}) {
  const status = statusInfo[message.status]
  const email = emailInfo(message.email_status)

  const subject = encodeURIComponent(`Re: your message to ${siteInfo.name}`)

  return (
    <div key={message.id} className="page-enter">
      <div className="border-b border-line p-5">
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 mb-3 xl:hidden">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to inbox
        </Button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={message.name} size="lg" />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-fg">{message.name}</h2>
              <a
                href={`mailto:${message.email}`}
                className="break-all text-sm text-accent hover:underline"
              >
                {message.email}
              </a>
            </div>
          </div>

          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        </div>

        <p className="mt-4 text-xs text-fg-muted">
          Message #{message.id} · Received {formatDateTime(message.created_at)}
          {loading && <span className="ml-2" aria-live="polite">· Refreshing...</span>}
        </p>
      </div>

      <div className="space-y-6 p-5">
        <section aria-labelledby="message-heading">
          <h3 id="message-heading" className="text-sm font-semibold text-fg">
            Message
          </h3>
          <div className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-surface-alt p-4 text-sm leading-7 text-fg">
            {message.message}
          </div>
        </section>

        <section aria-labelledby="email-heading">
          <h3 id="email-heading" className="text-sm font-semibold text-fg">
            Email notification
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge tone={email.tone}>{email.label}</StatusBadge>
            <span className="text-xs text-fg-muted">The notification sent to your team about this message.</span>
          </div>

          {message.email_error && (
            <p className="mt-2 break-words rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-xs text-danger">
              {message.email_error}
            </p>
          )}
        </section>

        <section aria-labelledby="manage-heading" className="border-t border-line pt-5">
          <h3 id="manage-heading" className="text-sm font-semibold text-fg">
            Manage message
          </h3>
          <p className="mt-1 text-sm text-fg-muted">Update the status after you have handled it.</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`mailto:${message.email}?subject=${subject}`}
              className={buttonStyles()}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Reply by email
            </a>

            {message.status !== 'replied' && (
              <Button variant="secondary" disabled={updating} onClick={() => onChange('replied')}>
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                Mark as replied
              </Button>
            )}

            {message.status !== 'read' && message.status !== 'archived' && (
              <Button variant="secondary" disabled={updating} onClick={() => onChange('read')}>
                <MailOpen className="h-4 w-4" aria-hidden="true" />
                Mark as read
              </Button>
            )}

            {message.status === 'archived' ? (
              <Button variant="secondary" disabled={updating} onClick={() => onChange('new')}>
                <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                Restore to inbox
              </Button>
            ) : (
              <Button variant="ghost" disabled={updating} onClick={() => onChange('archived')}>
                <Archive className="h-4 w-4" aria-hidden="true" />
                Archive
              </Button>
            )}
          </div>

          <div aria-live="polite" className="mt-3 min-h-5 text-sm text-fg-muted">
            {updating && 'Updating message...'}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-1 rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}

function ContactMessagesPage() {
  usePageTitle('Contact Messages')

  // null means "not loaded yet"
  const [messages, setMessages] = useState<ContactMessage[] | null>(null)
  const [selected, setSelected] = useState<ContactMessage | null>(null)

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<Filter>('all')

  const [refreshing, setRefreshing] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  // The message the admin opened last, so a slow response cannot overwrite a newer click
  const latestId = useRef<number | null>(null)

  const loadMessages = useCallback(async () => {
    try {
      setError('')

      const data = await getContactMessages()

      setMessages(data)
      setSelected((current) =>
        current && !data.some((message) => message.id === current.id) ? null : current
      )
    } catch (err) {
      console.error('Failed to load contact messages:', err)
      setError('Unable to load contact messages. Please try again.')
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    return scheduleLoad(loadMessages)
  }, [loadMessages])

  function reload() {
    setRefreshing(true)
    void loadMessages()
  }

  function replaceMessage(updated: ContactMessage) {
    setMessages((current) =>
      current ? current.map((item) => (item.id === updated.id ? updated : item)) : current
    )
  }

  async function openMessage(message: ContactMessage) {
    latestId.current = message.id

    // Show what the list already has straight away, then refresh from the server
    setSelected(message)
    setActionError('')
    setDetailLoading(true)

    try {
      let full = await getContactMessageById(message.id)

      // Automatically mark a new message as read when opened.
      if (full.status === 'new') {
        full = await updateContactMessageStatus(message.id, 'read')
      }

      replaceMessage(full)

      if (latestId.current === message.id) setSelected(full)
    } catch (err) {
      console.error('Failed to open contact message:', err)

      if (latestId.current === message.id) {
        setActionError('Unable to open this message. Please try again.')
      }
    } finally {
      if (latestId.current === message.id) setDetailLoading(false)
    }
  }

  async function changeStatus(status: ContactMessageStatus) {
    if (!selected || updating) return

    try {
      setUpdating(true)
      setActionError('')

      const updated = await updateContactMessageStatus(selected.id, status)

      replaceMessage(updated)
      setSelected(updated)
    } catch (err) {
      console.error('Failed to update contact message:', err)
      setActionError('Unable to update message status. Please try again.')
    } finally {
      setUpdating(false)
    }
  }

  function closeDetail() {
    latestId.current = null
    setSelected(null)
    setActionError('')
  }

  function clearFilters() {
    setSearch('')
    setActiveFilter('all')
  }

  // Search first, so the chip counts follow the search box
  const searched = useMemo(() => {
    const term = search.toLowerCase().trim()
    const list = messages ?? []

    if (!term) return list

    return list.filter(
      (message) =>
        message.name.toLowerCase().includes(term) ||
        message.email.toLowerCase().includes(term) ||
        message.message.toLowerCase().includes(term)
    )
  }, [messages, search])

  const visible = useMemo(
    () =>
      activeFilter === 'all'
        ? searched
        : searched.filter((message) => message.status === activeFilter),
    [searched, activeFilter]
  )

  const counts = useMemo(
    () =>
      Object.fromEntries(
        filters.map((filter) => [
          filter,
          filter === 'all'
            ? searched.length
            : searched.filter((message) => message.status === filter).length,
        ])
      ) as Record<Filter, number>,
    [searched]
  )

  const all = messages ?? []
  const newCount = all.filter((message) => message.status === 'new').length
  const repliedCount = all.filter((message) => message.status === 'replied').length
  const archivedCount = all.filter((message) => message.status === 'archived').length

  const loading = messages === null && !error
  const showSkeleton = useDelayedVisible(loading)
  const hasFilters = Boolean(search) || activeFilter !== 'all'

  function toggleFilter(next: ContactMessageStatus) {
    setActiveFilter(activeFilter === next ? 'all' : next)
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Contact messages</h1>
          <p className="mt-1 text-sm text-fg-muted">View and manage messages submitted through your website.</p>
        </div>

        <Button
          variant="secondary"
          onClick={reload}
          disabled={refreshing || loading}
          className="w-fit"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {loading && (
          <div role="status" aria-label="Loading messages" className="min-h-[32rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((n) => (
                    <Skeleton key={n} className="h-24 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-20 rounded-xl" />
                <div className="grid gap-6 xl:grid-cols-5">
                  <Skeleton className="h-96 rounded-xl xl:col-span-2" />
                  <Skeleton className="hidden h-96 rounded-xl xl:col-span-3 xl:block" />
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && error && messages === null && (
          <ErrorMessage title="Unable to load messages" message={error} onRetry={reload} />
        )}

        {messages !== null && (
          <>
            {error && <ErrorMessage title="Unable to refresh messages" message={error} onRetry={reload} />}

            <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard label="Total messages" value={messages.length} icon={Inbox} />
              <SummaryCard
                label="New"
                value={newCount}
                icon={Mail}
                active={activeFilter === 'new'}
                onClick={() => toggleFilter('new')}
              />
              <SummaryCard
                label="Replied"
                value={repliedCount}
                icon={CheckCheck}
                tone="success"
                active={activeFilter === 'replied'}
                onClick={() => toggleFilter('replied')}
              />
              <SummaryCard
                label="Archived"
                value={archivedCount}
                icon={Archive}
                tone="muted"
                active={activeFilter === 'archived'}
                onClick={() => toggleFilter('archived')}
              />
            </section>

            {messages.length === 0 ? (
              <EmptyState
                as="h2"
                icon={<Mail className="h-7 w-7" aria-hidden="true" />}
                title="No messages yet"
                message="Messages submitted through your website's contact form will appear here."
              />
            ) : (
              <>
                <div
                  role="search"
                  className="flex flex-col gap-3 rounded-xl border border-line bg-card p-3 shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative sm:max-w-sm sm:flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name, email or message"
                        aria-label="Search messages"
                        className={`${fieldClass(false)} pl-9`}
                      />
                    </div>

                    {hasFilters && (
                      <Button variant="ghost" size="sm" onClick={clearFilters} className="sm:ml-auto">
                        Clear filters
                      </Button>
                    )}
                  </div>

                  <FilterChips
                    label="Filter messages by status"
                    options={filters}
                    labels={filterLabels}
                    counts={counts}
                    value={activeFilter}
                    onChange={setActiveFilter}
                  />
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-5">
                  {/* Inbox: hidden on small screens while a message is open */}
                  <section
                    aria-labelledby="inbox-heading"
                    className={`overflow-hidden rounded-xl border border-line bg-card shadow-sm xl:col-span-2 ${
                      selected ? 'hidden xl:block' : ''
                    }`}
                  >
                    <div className="border-b border-line p-4">
                      <h2 id="inbox-heading" className="font-semibold text-fg">
                        Inbox
                      </h2>
                      <p className="mt-0.5 text-sm text-fg-muted" aria-live="polite">
                        Showing {visible.length} of {messages.length} messages
                      </p>
                    </div>

                    {visible.length === 0 ? (
                      <div className="p-5">
                        <EmptyState
                          as="h3"
                          icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                          title="No messages found"
                          message="Try a different search word or status."
                          action={
                            <Button variant="secondary" size="sm" onClick={clearFilters}>
                              Clear filters
                            </Button>
                          }
                        />
                      </div>
                    ) : (
                      <ul className="max-h-[650px] divide-y divide-line overflow-y-auto">
                        {visible.map((message) => (
                          <InboxItem
                            key={message.id}
                            message={message}
                            selected={selected?.id === message.id}
                            onOpen={(item) => void openMessage(item)}
                          />
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Message details */}
                  <section
                    aria-label="Message details"
                    className={`min-h-[400px] rounded-xl border border-line bg-card shadow-sm xl:col-span-3 ${
                      selected ? '' : 'hidden xl:block'
                    }`}
                  >
                    {selected ? (
                      <MessageDetail
                        message={selected}
                        loading={detailLoading}
                        updating={updating}
                        error={actionError}
                        onBack={closeDetail}
                        onChange={(status) => void changeStatus(status)}
                      />
                    ) : (
                      <div className="flex min-h-[400px] items-center justify-center p-6">
                        <EmptyState
                          as="h2"
                          className="w-full border-0 bg-transparent"
                          icon={<MailOpen className="h-7 w-7" aria-hidden="true" />}
                          title="Select a message"
                          message="Choose a message from your inbox to read it and manage its status."
                        />
                      </div>
                    )}
                  </section>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default ContactMessagesPage;
