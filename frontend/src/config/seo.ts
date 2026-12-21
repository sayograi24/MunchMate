export const siteName = 'Grab24'

export const contactFaqs = [
  {
    question: 'How do I request a vending machine quotation?',
    answer: 'Sign in, choose a vending machine from the catalogue, and submit an enquiry. Grab24 will prepare a quotation for you to review.',
  },
  {
    question: 'How do I pay for a vending machine?',
    answer: 'After you accept a quotation, our team will contact you to discuss the next steps. We do not accept payments through this website.',
  },
  {
    question: 'Does Grab24 deliver and install vending machines?',
    answer: 'Yes. Grab24 coordinates delivery and installation after your order is confirmed. Our team will keep you informed.',
  },
]

export type SeoPage = {
  path: string
  heading: string
  title: string
  description: string
  image?: string
  model?: string
  machineName?: string
  category?: string
  imageAlt?: string
}

export const publicPages: SeoPage[] = [
  {
    path: '/',
    heading: 'Smart vending solutions for your business',
    title: 'Vending Machines in Nepal',
    description: 'Browse Grab24’s vending machine catalogue, request a quotation, and arrange delivery and installation for your business in Nepal.',
  },
  {
    path: '/about',
    heading: 'About Grab24',
    title: 'About Grab24 Vendings',
    description: 'Learn how Grab24 helps businesses compare vending machines, request quotations, and coordinate purchase, delivery and installation.',
  },
  {
    path: '/machines',
    heading: 'Vending machine catalogue',
    title: 'Vending Machine Catalogue',
    description: 'Compare snack, beverage and combo vending machines. See model details and prices in NPR, then request a quotation from Grab24.',
  },
  {
    path: '/contact',
    heading: 'Contact Grab24',
    title: 'Contact Grab24 and Vending Machine FAQs',
    description: 'Contact Grab24 about vending machines, quotations or orders. Find answers about enquiries, quotations, delivery and installation.',
  },
  {
    path: '/terms',
    heading: 'Terms & Conditions',
    title: 'Terms & Conditions',
    description: 'Read Grab24’s terms for vending machine quotations, orders, payments, delivery and installation.',
  },
  {
    path: '/privacy',
    heading: 'Privacy Policy',
    title: 'Privacy Policy',
    description: 'Read how Grab24 handles customer information when you use its website, request a quotation or place an order.',
  },
]

type SeoMachine = {
  id: number
  name: string
  category_name: string
  model_number: string
  description: string | null
  primary_image: string | null
}

export function machineSeo(machine: SeoMachine, imageBase?: string | null): SeoPage {
  const summary = machine.description?.replace(/\s+/g, ' ').trim()
  const description = summary && summary.length > 160
    ? `${summary.slice(0, 157).replace(/\s+\S*$/, '')}…`
    : summary || `View specifications and request a quotation for ${machine.name}, model ${machine.model_number}, from Grab24.`

  return {
    path: `/machines/${machine.id}`,
    heading: machine.name,
    title: `${machine.name} – ${machine.model_number}`,
    description,
    image: resolvePublicUrl(machine.primary_image, imageBase),
    imageAlt: machine.name,
    model: machine.model_number,
    machineName: machine.name,
    category: machine.category_name,
  }
}

export function resolvePublicUrl(value: string | null | undefined, base?: string | null) {
  if (!value) return undefined
  try {
    const url = new URL(value, base ?? undefined)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : undefined
  } catch {
    return undefined
  }
}

export function publicSiteOrigin(value: string | undefined) {
  const url = resolvePublicUrl(value?.trim())
  return url ? new URL(url).origin : undefined
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!)
}

function structuredData(page: SeoPage, origin: string) {
  const home = `${origin}/`
  const canonical = `${origin}${page.path}`
  const organization = `${home}#organization`

  if (page.path === '/') return [
    { '@type': 'Organization', '@id': organization, name: siteName, alternateName: 'Grab24 Vendings', url: home },
    { '@type': 'WebSite', '@id': `${home}#website`, name: siteName, url: home, publisher: { '@id': organization }, inLanguage: 'en' },
  ]

  const breadcrumb = [
    { name: 'Home', item: home },
    ...(page.model ? [{ name: 'Vending machines', item: `${origin}/machines` }] : []),
    { name: page.heading, item: canonical },
  ]
  return [
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumb.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
    },
    ...(page.model ? [{
      '@type': 'Product', '@id': `${canonical}#product`, url: canonical, name: page.machineName,
      model: page.model, category: page.category, description: page.description, image: page.image,
    }] : []),
  ]
}

export function seoHead(page?: SeoPage, origin?: string, noIndex = false) {
  if (!page) return noIndex ? '<meta data-grab24-seo name="robots" content="noindex,follow">' : ''

  const tag = (attribute: 'name' | 'property', name: string, value: string) =>
    `<meta data-grab24-seo ${attribute}="${name}" content="${escapeHtml(value)}">`
  const title = `${page.title} | ${siteName}`
  const canonical = origin && `${origin}${page.path}`
  const tags = [
    tag('name', 'description', page.description),
    tag('property', 'og:type', page.model ? 'product' : 'website'),
    tag('property', 'og:site_name', siteName),
    tag('property', 'og:title', title),
    tag('property', 'og:description', page.description),
    tag('name', 'twitter:card', page.image ? 'summary_large_image' : 'summary'),
    tag('name', 'twitter:title', title),
    tag('name', 'twitter:description', page.description),
  ]
  if (page.image) {
    tags.push(tag('property', 'og:image', page.image), tag('name', 'twitter:image', page.image))
    if (page.imageAlt) tags.push(tag('property', 'og:image:alt', page.imageAlt))
  }
  if (origin && canonical) {
    tags.push(`<link data-grab24-seo rel="canonical" href="${escapeHtml(canonical)}">`)
    tags.push(tag('property', 'og:url', canonical))
    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': structuredData(page, origin) })
      .replace(/</g, '\\u003c')
    tags.push(`<script data-grab24-seo type="application/ld+json">${json}</script>`)
  }
  return tags.join('\n')
}
