import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardList, FileText, Package, Truck, Wrench } from 'lucide-react'

const journey = [
  { icon: ClipboardList, title: 'Enquiries', text: 'Tell us which machines you are interested in.' },
  { icon: FileText, title: 'Quotations', text: 'Review itemised prices and respond online.' },
  { icon: Package, title: 'Confirm', text: 'Accept a quotation and discuss the next steps with our team.' },
  { icon: Truck, title: 'Delivery', text: 'Coordinate delivery with our team.' },
  { icon: Wrench, title: 'Installation', text: 'Arranged with our team after delivery.' },
]

export default function JourneyCard() {
  return (
    <div className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-8">
      <h3 className="text-xl font-bold text-fg">Everything in one place</h3>
      <p className="mt-2 text-sm leading-6 text-fg-muted">
        From your first enquiry to a running machine, our team can help with every step.
      </p>

      <ol className="relative mt-6 space-y-5">
        <span aria-hidden="true" className="absolute bottom-5 left-5 top-5 w-px -translate-x-1/2 bg-line" />

        {journey.map(({ icon: Icon, title, text }) => (
          <li key={title} className="relative flex items-center gap-4">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent ring-4 ring-card">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-fg">{title}</p>
              <p className="text-sm text-fg-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-6 border-t border-line pt-5 text-sm leading-6 text-fg-muted">
        Every business has different needs, so you can enquire about several machine models and
        quantities before deciding which solution works for you.
      </p>

      <Link
        to="/machines"
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
      >
        View our machines
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  )
}