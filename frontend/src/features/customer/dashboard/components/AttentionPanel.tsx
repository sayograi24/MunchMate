
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, type LucideIcon } from 'lucide-react'

export type AttentionItem = {
  key: string
  icon: LucideIcon
  title: string
  detail: string
  to: string
  action: string
}

const MAX_SHOWN = 4

function AttentionPanel({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return (
      <section className="flex items-center gap-3 rounded-xl border border-success-line bg-success-bg p-4">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-fg">
            You are all caught up
          </h2>
          <p className="text-xs text-fg-muted">
            Nothing needs your attention right now.
          </p>
        </div>
      </section>
    )
  }

  const shown = items.slice(0, MAX_SHOWN)
  const hidden = items.length - shown.length

  return (
    <section className="overflow-hidden rounded-xl border border-brand-red/30 bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-line bg-brand-red/5 px-4 py-3">
        <h2 className="text-sm font-semibold text-fg">
          Needs your attention
        </h2>
        <span className="rounded-full bg-brand-red px-2 py-0.5 text-xs font-bold text-white">
          {items.length}
        </span>
      </div>

      <ul className="divide-y divide-line">
        {shown.map(({ key, icon: Icon, title, detail, to, action }) => (
          <li key={key}>
            <Link
              to={to}
              aria-label={`${action}: ${title}`}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hover"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">
                  {title}
                </span>
                <span className="mt-0.5 block truncate text-xs text-fg-muted">
                  {detail}
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-1 text-accent">
                <span className="hidden text-xs font-medium sm:inline">
                  {action}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <div className="border-t border-line px-4 py-2.5">
          <p className="text-xs text-fg-muted">
            {hidden} more items ·{' '}
            <Link to="/customer/quotations" className="font-medium text-accent hover:underline">
              View quotations
            </Link>
          </p>
        </div>
      )}
    </section>
  )
}

export default AttentionPanel;
