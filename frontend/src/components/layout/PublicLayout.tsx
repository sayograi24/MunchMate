import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { buttonStyles } from '../ui/Button'
import ThemeToggle from '../ui/ThemeToggle'
import Container from './Container'
import Logo from '../common/Logo'
import { useAuth } from '../../app/providers/AuthProvider'
import AccountDropdown from './AccountDropdown'
import { customerReturnPath } from '../../features/auth/customerReturnPath'
import type { EnquiryDraft } from '../../features/public/enquiries/types/enquiry.types'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/machines', label: 'Vending Machines' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `relative px-3 py-2 text-base font-medium transition-colors hover:text-accent ${
    isActive
      ? 'text-accent after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-accent'
      : 'text-fg'
  }`
}

function mobileNavClass({ isActive }: { isActive: boolean }) {
  return `block rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-accent ${
    isActive ? 'bg-brand-red/10 text-accent' : 'text-fg'
  }`
}

function PublicLayout() {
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

      <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-16 focus:outline-none">
        <div key={pathname} className="page-enter">
          {(!authPage || !isLoading) && <Outlet context={enquiryDraft} />}
        </div>
      </main>

      <footer className="border-t border-line bg-surface-alt">
        <Container className="py-4 text-center text-sm text-fg-muted">
          <p>© {new Date().getFullYear()} Grab24. All rights reserved.</p>
          <nav aria-label="Footer" className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
            <Link to="/about" className="hover:text-accent">About</Link>
            <Link to="/terms" className="hover:text-accent">Terms &amp; Conditions</Link>
            <Link to="/privacy" className="hover:text-accent">Privacy Policy</Link>
          </nav>
        </Container>
      </footer>
    </div>
  )
}

export default PublicLayout
