import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { buttonStyles } from '../ui/Button'
import ThemeToggle from '../ui/ThemeToggle'
import Container from './Container'
import Logo from '../common/Logo'
import { useAuth } from '../../app/providers/AuthProvider'
import { usePublicContact } from '../../app/providers/BusinessSettingsContext'
import AccountDropdown from './AccountDropdown'
import { customerReturnPath } from '../../features/auth/customerReturnPath'
import type { EnquiryDraft } from '../../features/public/enquiries/types/enquiry.types'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About Us' },
  { to: '/machines', label: 'Vending Machines' },  
  { to: '/contact', label: 'Contact' },
]

const footerLinks = [
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/privacy', label: 'Privacy Policy' },
]

// Social icons are inline SVGs: recent lucide-react versions removed brand icons
type IconProps = { className?: string }

function SocialSvg({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

function Facebook({ className }: IconProps) {
  return (
    <SocialSvg className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </SocialSvg>
  )
}

function Instagram({ className }: IconProps) {
  return (
    <SocialSvg className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </SocialSvg>
  )
}

// social media page href
const socialLinks = [
  { href: 'https://www.facebook.com/', label: 'Facebook', Icon: Facebook },
  { href: 'https://www.instagram.com/', label: 'Instagram', Icon: Instagram },
  
]

// Footer link with an underline that draws in from the left on hover
const footerLinkClass =
  'relative inline-block w-fit transition-colors hover:text-accent ' +
  'after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left ' +
  'after:scale-x-0 after:bg-current after:transition-transform after:duration-300 ' +
  'hover:after:scale-x-100 motion-reduce:after:transition-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red'

// Desktop nav: a thin underline slides in on hover and stays on the active page
function navClass({ isActive }: { isActive: boolean }) {
  return (
    'relative px-3 py-2 text-base font-medium transition-colors duration-200 hover:text-accent ' +
    'after:absolute after:inset-x-3 after:-bottom-0 after:h-0.5 after:origin-left after:rounded-full ' +
    'after:bg-accent after:transition-transform after:duration-200 ' +
    'motion-reduce:after:transition-none ' +
    (isActive
      ? 'text-accent after:scale-x-100'
      : 'text-fg after:scale-x-0 hover:after:scale-x-100')
  )
}

// Mobile nav: simple color and background change
function mobileNavClass({ isActive }: { isActive: boolean }) {
  return `block rounded-md px-3 py-3 text-base font-medium transition-colors duration-200 hover:bg-brand-red/5 hover:text-accent ${
    isActive ? 'bg-brand-red/10 text-accent' : 'text-fg'
  }`
}

function PublicLayout() {
  const { phone, email, phoneHref, emailHref } = usePublicContact()
  const { user, isLoading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const enquiryDraft = useRef<EnquiryDraft | null>(null)
  const { pathname, state } = useLocation()
  const closeMenu = () => setMenuOpen(false)

  const isHome = pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  // Transparent only on Home, at the very top, with the mobile menu closed
  const transparent = isHome && !scrolled && !menuOpen
  const authPage = pathname === '/login' || pathname === '/register'
  if (authPage && user) return <Navigate to={user.role === 'Admin' ? '/admin' : customerReturnPath(state)} replace />

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollRestoration />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-fg focus:shadow"
      >
        Skip to content
      </a>

      {/* Navbar */}
      <header
        onKeyDown={(event) => {
          if (menuOpen && event.key === 'Escape' && !event.defaultPrevented) {
            closeMenu()
            menuButtonRef.current?.focus()
          }
        }}
        className={`${isHome ? 'fixed inset-x-0' : 'sticky'} top-0 z-40 border-b transition-colors duration-200 ${
          transparent
            ? 'border-transparent bg-transparent'
            : 'border-line bg-surface/95 shadow-sm backdrop-blur'
        }`}
      >
        <nav aria-label="Main">
          <Container className="flex h-16 min-w-0 items-center justify-between gap-2">
            <Link
              to="/"
              onClick={closeMenu}
              className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              <Logo />
            </Link>

            {/* Desktop menu */}
            <div className="ml-auto hidden items-center gap-1 lg:flex">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
                  {l.label}
                </NavLink>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <ThemeToggle />

              {user ? (
                <AccountDropdown key={pathname} />
              ) : (
                !isLoading && (
                  <span className="ml-2 hidden lg:block">
                    <Link to="/login" onClick={closeMenu} className={buttonStyles({ size: 'sm' })}>
                      Login
                    </Link>
                  </span>
                )
              )}

              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? 'mobile-menu' : undefined}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="shrink-0 rounded-md p-2.5 text-fg-muted hover:bg-hover hover:text-fg lg:hidden"
              >
                {menuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </Container>
        </nav>

        {/* Mobile menu panel */}
        {menuOpen && (
          <div id="mobile-menu" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line lg:hidden">
            <Container className="flex flex-col gap-1 py-3">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  onClick={closeMenu}
                  className={mobileNavClass}
                >
                  {l.label}
                </NavLink>
              ))}
              {!user && !isLoading && (
                <Link to="/login" onClick={closeMenu} className={`${buttonStyles()} mt-2`}>
                  Login
                </Link>
              )}
            </Container>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-16 focus:outline-none">
        <div key={pathname} className="page-enter">
          {(!authPage || !isLoading) && <Outlet context={enquiryDraft} />}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface-alt">
        <Container className="flex flex-col items-center justify-between gap-4 py-5 text-sm text-fg-muted md:flex-row">
          <div className="min-w-0 text-center md:text-left">
            <div className="mb-1 flex flex-wrap justify-center gap-x-4 gap-y-1 md:justify-start">
              <a className={footerLinkClass} href={phoneHref}>{phone}</a>
              <a className={`${footerLinkClass} break-all`} href={emailHref}>{email}</a>
            </div>
            <p>© {new Date().getFullYear()} Grab24. All rights reserved.</p>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                {footerLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className={footerLinkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />

            <ul aria-label="Social media" className="flex items-center gap-2">
              {socialLinks.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-fg-muted transition-colors duration-200 hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </footer>
    </div>
  )
}

export default PublicLayout
