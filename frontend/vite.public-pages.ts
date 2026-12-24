import type { Plugin } from 'vite'
import {
  contactFaqs, escapeHtml, machineSeo, publicPages, publicSiteOrigin, resolvePublicUrl,
  seoHead, siteName, type SeoPage,
} from './src/config/seo.ts'

const privatePaths = ['/login', '/register', '/enquiries/new', '/admin', '/admin/login', '/customer']
const nav = '<nav aria-label="Main"><a href="/">Grab24</a> · <a href="/machines">Machines</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></nav>'

function renderPage(template: string, page: SeoPage, origin: string | undefined, machines: SeoPage[]) {
  const logoPath = template.match(/<link\s+rel="icon"[^>]*href="([^"]+)"/)?.[1]
  const metadata = {
    ...page,
    image: page.image || resolvePublicUrl(logoPath, origin),
    imageAlt: page.image ? page.imageAlt : `${siteName} logo`,
  }
  const catalogue = (page.path === '/' || page.path === '/machines') && machines.length
    ? `<h2>Vending machines</h2><ul>${machines.map((machine) =>
        `<li><a href="${escapeHtml(machine.path)}">${escapeHtml(machine.heading)}</a></li>`).join('')}</ul>`
    : ''
  const faq = page.path === '/contact'
    ? `<h2>Frequently asked questions</h2>${contactFaqs.map(({ question, answer }) =>
        `<h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>`).join('')}`
    : ''
  const model = page.model ? `<p>Model: ${escapeHtml(page.model)}</p>` : ''
  const image = page.image ? `<img src="${escapeHtml(page.image)}" alt="${escapeHtml(page.imageAlt ?? page.heading)}">` : ''
  const content = `${nav}<main><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p>${model}${image}${catalogue}${faq}</main>`
  return template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(page.title)} | ${siteName}</title>`)
    .replace('</head>', () => `${seoHead(metadata, origin)}\n</head>`)
    .replace(/<div id="root">[\s\S]*?<\/div>/, () => `<div id="root">${content}</div>`)
}

async function loadMachinePages(endpoint: string | undefined, imageOrigin: string | undefined) {
  if (!endpoint) return []
  const url = resolvePublicUrl(endpoint)
  if (!url) throw new Error('SEO_CATALOG_API_URL must be an absolute HTTP or HTTPS URL.')
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`SEO catalogue request failed (HTTP ${response.status}).`)
  const responseBody: unknown = await response.json()
  if (!responseBody || typeof responseBody !== 'object' ||
      !('machines' in responseBody) || !Array.isArray(responseBody.machines)) {
    throw new Error('SEO catalogue response must contain a machines list.')
  }

  const machines = new Map<number, SeoPage>()
  for (const entry of responseBody.machines) {
    if (!entry || !Number.isSafeInteger(entry.id) || entry.id <= 0 ||
      typeof entry.name !== 'string' || !entry.name.trim() ||
      typeof entry.model_number !== 'string' || !entry.model_number.trim() ||
      typeof entry.category_name !== 'string') {
      throw new Error('SEO catalogue contains an invalid public machine.')
    }
    machines.set(entry.id, machineSeo({
      id: entry.id,
      name: entry.name.trim(),
      model_number: entry.model_number.trim(),
      category_name: entry.category_name,
      description: typeof entry.description === 'string' ? entry.description : null,
      primary_image: typeof entry.primary_image === 'string' ? entry.primary_image : null,
    }, imageOrigin))
  }
  return [...machines.values()]
}

export function publicPagesPlugin(settings: { siteUrl?: string; apiBase?: string; catalogueUrl?: string }): Plugin {
  const origin = publicSiteOrigin(settings.siteUrl)
  if (settings.siteUrl?.trim() && !origin) throw new Error('VITE_SITE_URL must be an absolute HTTP or HTTPS site origin.')
  const apiBase = resolvePublicUrl(settings.apiBase, origin)
  const imageOrigin = apiBase ? new URL(apiBase).origin : origin

  return {
    name: 'grab24-public-pages',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        if (!context.server) return html
        const path = (context.originalUrl ?? context.path).split('?')[0].replace(/\/+$/, '') || '/'
        const page = publicPages.find((item) => item.path === path)
        return page ? renderPage(html, page, origin, []) : html
      },
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const entry = bundle['index.html']
        if (!entry || entry.type !== 'asset' || typeof entry.source !== 'string') return
        const template = entry.source
        const machines = await loadMachinePages(settings.catalogueUrl, imageOrigin)
        const pages = [...publicPages, ...machines]
        entry.source = renderPage(template, publicPages[0], origin, machines)
        this.emitFile({ type: 'asset', fileName: 'spa.html', source: template })

        for (const page of pages.slice(1)) {
          this.emitFile({
            type: 'asset',
            fileName: `${page.path.slice(1)}/index.html`,
            source: renderPage(template, page, origin, machines),
          })
        }
        for (const path of privatePaths) {
          this.emitFile({
            type: 'asset',
            fileName: `${path.slice(1)}/index.html`,
            source: template.replace('</head>', `${seoHead(undefined, undefined, true)}\n</head>`),
          })
        }

        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`,
        })
        if (origin) {
          const locations = pages.map(({ path }) => `  <url><loc>${escapeHtml(origin + path)}</loc></url>`).join('\n')
          this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations}\n</urlset>\n`,
          })
        }
      },
    },
  }
}
