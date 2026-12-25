import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  List,
  Mail,
  MapPin,
  Phone,
  Printer,
  type LucideIcon,
} from 'lucide-react'

import Container from '../../../../components/layout/Container'
import PageHeader from '../../../../components/layout/PageHeader'
import Button, { buttonStyles } from '../../../../components/ui/Button'
import { siteInfo } from '../../../../config/site'
import { usePublicContact } from '../../../../app/providers/BusinessSettingsContext'

import type { LegalBlock, LegalSection } from '../types/legal.types'

type RelatedLink = { to: string; title: string; text: string }

interface LegalPageProps {
  icon: LucideIcon
  title: React.ReactNode
  printTitle: string
  description: string
  summary: string[]
  sections: LegalSection[]
  related: RelatedLink[]
}

// The section nearest the top of the screen counts as the one being read
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? '')

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return

    const visible = new Set<string>()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        })

        const first = ids.find((id) => visible.has(id))
        if (first) setActive(first)
      },
      { rootMargin: '-15% 0px -70% 0px' }
    )

    ids.forEach((id) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })

    return () => observer.disconnect()
  }, [ids])

  return active
}

function TocList({
  sections,
  active,
  onNavigate,
}: {
  sections: LegalSection[]
  active: string
  onNavigate?: () => void
}) {
  return (
    <ol className="space-y-0.5">
      {sections.map((section, index) => {
        const current = active === section.id

        return (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={onNavigate}
              aria-current={current ? 'location' : undefined}
              className={`flex gap-3 border-l-2 py-1.5 pl-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red ${
                current
                  ? 'border-brand-red font-medium text-accent'
                  : 'border-line text-fg-muted hover:text-fg'
              }`}
            >
              <span className="w-5 shrink-0 tabular-nums">{index + 1}.</span>
              <span>{section.title}</span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return <p className="mt-4 leading-7 text-fg-muted">{block}</p>
  }

  if ('list' in block) {
    return (
      <ul className="mt-4 space-y-2.5">
        {block.list.map((item) => (
          <li key={item} className="flex gap-3 leading-7 text-fg-muted">
            <span aria-hidden="true" className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    )
  }

  if ('definitions' in block) {
    return (
      <dl className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {block.definitions.map(([label, text]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-semibold text-fg">{label}</dt>
            <dd className="text-sm leading-6 text-fg-muted sm:col-span-2">{text}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <div
      role="note"
      className="mt-4 flex gap-3 rounded-xl border border-brand-red/30 bg-brand-red/5 p-4 text-sm leading-6 text-fg"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      <p>{block.note}</p>
    </div>
  )
}

function ContactCard() {
  const { phone, email, phoneHref, emailHref } = usePublicContact()
  const rows = [
    { icon: MapPin, label: 'Address', value: siteInfo.address, href: undefined },
    {
      icon: Phone,
      label: 'Phone',
      value: phone,
      href: phoneHref,
    },
    {
      icon: Mail,
      label: 'Email',
      value: email,
      href: emailHref,
    },
    { icon: Clock, label: 'Hours', value: siteInfo.hours, href: undefined },
  ].filter((row) => row.value)

  return (
    <section
      aria-labelledby="legal-contact-heading"
      className="rounded-xl border border-line bg-card p-5 shadow-sm sm:p-6"
    >
      <h2 id="legal-contact-heading" className="font-semibold text-fg">
        Questions? Talk to us
      </h2>
      <p className="mt-1 text-sm text-fg-muted">
        Our team is happy to explain anything on this page.
        {siteInfo.registrationNumber && <> Registration number: {siteInfo.registrationNumber}.</>}
      </p>

      {rows.length > 0 && (
        <ul className="mt-4 space-y-3">
          {rows.map(({ icon: Icon, label, value, href }) => (
            <li key={label} className="flex items-start gap-3 text-sm">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="sr-only">{label}: </span>
                {href ? (
                  <a href={href} className="text-accent hover:underline">
                    {value}
                  </a>
                ) : (
                  <span className="text-fg">{value}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Link to="/contact" className={`${buttonStyles({ variant: 'secondary', size: 'sm' })} mt-5`}>
        Contact us
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  )
}

export default function LegalPage({
  icon,
  title,
  printTitle,
  description,
  summary,
  sections,
  related,
}: LegalPageProps) {
  const ids = useMemo(() => sections.map((section) => section.id), [sections])
  const active = useActiveSection(ids)
  const [tocOpen, setTocOpen] = useState(false)

  return (
    <>
      <div className="print:hidden">
        <PageHeader icon={icon} title={title} description={description} />
      </div>

      <Container className="py-10 sm:py-14">
        <h1 className="hidden text-3xl font-bold print:block">{printTitle}</h1>

        <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
          {/* Contents */}
          <aside className="print:hidden">
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setTocOpen((open) => !open)}
                aria-expanded={tocOpen}
                aria-controls="legal-toc-mobile"
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm font-semibold text-fg shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              >
                <span className="flex items-center gap-2">
                  <List className="h-4 w-4 text-accent" aria-hidden="true" />
                  On this page
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-fg-muted transition-transform ${tocOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {tocOpen && (
                <nav
                  id="legal-toc-mobile"
                  aria-label="On this page"
                  className="mt-3 rounded-xl border border-line bg-card p-4 shadow-sm"
                >
                  <TocList sections={sections} active={active} onNavigate={() => setTocOpen(false)} />
                </nav>
              )}
            </div>

            <nav
              aria-label="On this page"
              className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
            >
              <p className="mb-3 text-xs font-semibold text-fg-muted">On this page</p>
              <TocList sections={sections} active={active} />
            </nav>
          </aside>

          {/* Content */}
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Last updated {siteInfo.legalUpdated}
              </p>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                className="print:hidden"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print or save as PDF
              </Button>
            </div>

            <section
              aria-labelledby="legal-summary-heading"
              className="mt-6 rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-5 shadow-sm sm:p-6"
            >
              <h2 id="legal-summary-heading" className="font-semibold text-fg">
                In short
              </h2>
              <p className="mt-1 text-sm text-fg-muted">
                A plain-language overview. The full text below is what applies.
              </p>

              <ul className="mt-4 space-y-3">
                {summary.map((point) => (
                  <li key={point} className="flex gap-3 text-sm leading-6 text-fg">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </section>

            <div className="mt-10 divide-y divide-line">
              {sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-title`}
                  className="scroll-mt-24 py-8 first:pt-0"
                >
                  <h2
                    id={`${section.id}-title`}
                    className="flex items-baseline gap-3 text-xl font-bold tracking-tight text-fg"
                  >
                    <span className="text-base font-semibold tabular-nums text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {section.title}
                  </h2>

                  {section.blocks.map((block, blockIndex) => (
                    <Block key={blockIndex} block={block} />
                  ))}
                </section>
              ))}
            </div>

            <div className="mt-6 grid gap-5 print:hidden sm:grid-cols-2">
              <ContactCard />

              <div className="space-y-5">
                {related.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group block rounded-xl border border-line bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                  >
                    <p className="font-semibold text-fg">{item.title}</p>
                    <p className="mt-1 text-sm text-fg-muted">{item.text}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                      Read
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </>
  )
}
