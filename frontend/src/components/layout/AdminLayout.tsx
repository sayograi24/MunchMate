import { useEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  Boxes,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Truck,
  UserCog,
  Users,
  Warehouse,
  Wrench,
  X,
  Tags,
  Mail
} from 'lucide-react'

import Logo from '../common/Logo'
import { useAuth } from '../../app/providers/AuthProvider'
import Button from '../ui/Button'
import ThemeToggle from '../ui/ThemeToggle'

const groups = [
  {
    label: null,
    links: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Catalogue',
    links: [
      { to: '/admin/machines', label: 'Machine models', icon: Boxes },
      { to: '/admin/machine-categories', label: 'Machine categories', icon: Tags },
      { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
    ],
  },
  {
    label: 'Sales',
    links: [
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/enquiries', label: 'Enquiries', icon: ClipboardList },
      { to: '/admin/quotations', label: 'Quotations', icon: FileText },
      { to: '/admin/orders', label: 'Orders', icon: Package },
      { to: '/admin/payments', label: 'Payment history', icon: CreditCard },
    ],
  },
  {
    label: 'Communication',
    links: [
      { to: '/admin/contact-messages', label: 'Contact Messages', icon: Mail },
    ],
  },
  {
    label: 'Fulfilment',
    links: [
      { to: '/admin/deliveries', label: 'Deliveries', icon: Truck },
      { to: '/admin/installations', label: 'Installations', icon: Wrench },
    ],
  },
  {
    label: 'Administration',
    links: [
      { to: '/admin/staff', label: 'Staff', icon: UserCog },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
]

function sideLinkClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-brand-red/10 text-accent'
      : 'text-fg-muted hover:bg-hover hover:text-fg'
  }`
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label ?? 'main'}>
          {group.label && (
            <p className="px-3 pb-2 text-xs font-semibold text-fg-muted">{group.label}</p>
          )}
          <div className="flex flex-col gap-1">
            {group.links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={'end' in link ? link.end : false}
                onClick={onNavigate}
                className={sideLinkClass}
              >
                <link.icon className="h-5 w-5" aria-hidden="true" />
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}

function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Adjust this line to match the fields your user object really has
  const displayName = user?.email ?? 'Admin'

  const closeMenu = () => setMenuOpen(false)

  // While the drawer is open: Escape closes it, the page behind it does not scroll,
  // and keyboard focus starts on the close button
  useEffect(() => {
    if (!menuOpen) return

    const menuButton = menuButtonRef.current

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError(false)
    try {
      await logout()
      navigate('/admin/login', { replace: true })
    } catch {
      setLogoutError(true)
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-alt">
      <ScrollRestoration />

      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-fg focus:shadow"
      >
        Skip to content
      </a>

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="rounded-md p-2 text-fg-muted transition-colors hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-brand-red lg:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>

          <Link
            to="/admin"
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          >
            <Logo />
          </Link>
          <span className="hidden rounded-full bg-brand-red/10 px-2.5 py-0.5 text-xs font-semibold text-accent sm:inline">
            Admin
          </span>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-sm text-fg-muted transition-colors hover:bg-hover hover:text-fg md:inline-flex"
            >
              View website
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <ThemeToggle />
            <Button variant="secondary" size="sm" onClick={handleLogout} loading={loggingOut} loadingText="Logging out…">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
              <span className="sr-only sm:hidden">Log out</span>
            </Button>
          </div>
        </div>
        {logoutError && <p role="alert" className="px-4 pb-2 text-right text-sm text-danger">Couldn’t log out. Try again.</p>}
      </header>

      <div className="flex flex-1">
        {/* Desktop: sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:block">
          <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col p-4">
            <div className="mb-4 rounded-lg bg-surface-alt px-3 py-3">
              <p className="text-xs text-fg-muted">Signed in as</p>
              <p className="truncate text-sm font-semibold text-fg">{displayName}</p>
            </div>

            <div className="-mr-2 flex-1 overflow-y-auto pr-2">
              <NavList />
            </div>
          </div>
        </aside>

        <main
          id="admin-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <div key={pathname} className="page-enter mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Phone and tablet: slide-out menu */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
          className="fixed inset-0 z-50 lg:hidden"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={closeMenu}
            className="absolute inset-0 bg-black/50"
          />

          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
              <Logo />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                className="rounded-md p-2 text-fg-muted transition-colors hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-brand-red"
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="mb-4 rounded-lg bg-surface-alt px-3 py-3">
                <p className="text-xs text-fg-muted">Signed in as</p>
                <p className="truncate text-sm font-semibold text-fg">{displayName}</p>
              </div>

              <NavList onNavigate={closeMenu} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminLayout;
