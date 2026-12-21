import {
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  Headset,
  PackageCheck,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react'

import Reveal from '../../../components/ui/Reveal'
import Container from '../../../components/layout/Container'
import PageHeader from '../../../components/layout/PageHeader'
import { siteInfo } from '../../../config/site'
import { usePageTitle } from '../../../utils/usePageTitle'

import CallToAction from '../home/components/CallToAction'
import JourneyCard from './components/JourneyCard'
import ProcessSteps, { type ProcessStep } from './components/ProcessSteps'
import SectionHeading from './components/SectionHeading'

const services = [
  {
    icon: ShoppingBag,
    title: 'Vending machine solutions',
    description:
      'Explore vending machine models and find an option that suits your business requirements.',
  },
  {
    icon: Boxes,
    title: 'Flexible quotations',
    description: 'Request quotations for one or multiple machine models based on your needs.',
  },
  {
    icon: PackageCheck,
    title: 'Delivery and installation',
    description: 'Coordinate machine delivery and installation after your order is confirmed.',
  },
  {
    icon: Headset,
    title: 'Customer support',
    description: 'Get in touch with our team for questions about machines, quotations and orders.',
  },
]

const steps: ProcessStep[] = [
  {
    icon: Search,
    title: 'Explore',
    description: 'Browse our vending machine catalogue and compare available models.',
  },
  {
    icon: ClipboardList,
    title: 'Enquire',
    description: 'Choose the machines you are interested in and submit a quotation request.',
  },
  {
    icon: CheckCircle2,
    title: 'Confirm',
    description: 'Review your quotation and confirm your interest; our team will arrange the next steps.',
  },
  {
    icon: Truck,
    title: 'Receive',
    description: 'Coordinate delivery and installation arrangements with our team.',
  },
]

function AboutPage() {
  usePageTitle('About us')

  return (
    <>
      {/* Hero */}
      <PageHeader
        icon={Building2}
        title={
          <>
            Making vending machine solutions{' '}
            <span className="text-accent">easier to explore</span>
          </>
        }
        description={`${siteInfo.name} helps businesses explore vending machine options, request quotations, and coordinate buying and receiving their machines.`}
      >
        
      </PageHeader>

      {/* Who we are */}
      <section className="bg-surface py-16 sm:py-20">
        <Container>
          <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Who we are"
                title="Your vending machine purchasing journey, made simpler."
              />

              <p className="mt-6 leading-7 text-fg-muted">
                Choosing the right vending machine is an important decision for any business. We
                provide a place where customers can explore machine options, understand the
                available models, and request quotations according to their requirements.
              </p>

              <p className="mt-4 leading-7 text-fg-muted">
                Our process brings machine enquiries, quotations, delivery and
                installation coordination together in one customer experience.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <JourneyCard />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* What we offer */}
      <section className="border-y border-line bg-surface-alt py-16 sm:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="What we offer"
              title="Support throughout the purchasing process"
              description="From exploring machines to coordinating delivery, our process is designed to make each step clear."
            />
          </Reveal>

          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ icon: Icon, title, description }, index) => (
              <li key={title}>
                <Reveal delay={index * 80} className="h-full">
                  <article className="group h-full rounded-xl border border-line border-t-4 border-t-brand-red bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-red/10 text-accent transition-colors group-hover:bg-brand-red group-hover:text-white">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>

                    <h3 className="mt-5 text-lg font-semibold text-fg">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-fg-muted">{description}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* How it works */}
      <section className="bg-surface py-16 sm:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="How it works"
              title="Four simple steps"
              description="A straightforward process to help you move from exploring machines to receiving your order."
            />
          </Reveal>

          <Reveal className="mt-14" delay={120}>
            <ProcessSteps steps={steps} />
          </Reveal>
        </Container>
      </section>

      {/* Call to action: the same band as the home page */}
      <CallToAction />
    </>
  )
}

export default AboutPage;
