import { useState, type FormEventHandler } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react'
import AuthShell from '../../../components/layout/AuthShell'
import MachineArt from '../../../components/common/MachineArt'
import Logo from '../../../components/common/Logo'

import { useAuth } from '../../../app/providers/AuthProvider'
import Button from '../../../components/ui/Button'
import Input from '../../../components/ui/Input'
import PasswordInput from '../../../components/ui/PasswordInput'
import { siteInfo } from '../../../config/site'
import { usePageTitle } from '../../../utils/usePageTitle'
import { customerReturnPath } from '../customerReturnPath'


function LoginPage({ portal = 'customer' }: { portal?: 'admin' | 'customer' }) {
  const isAdmin = portal === 'admin'
  usePageTitle(isAdmin ? 'Admin sign in' : 'Log in');
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [needsCode, setNeedsCode] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  type LoginLocationState = {
    from?: { pathname?: string; search?: string; hash?: string }
    message?: string
  } | null;

  const state = location.state as LoginLocationState
  const previousLocation = state?.from;
  const notice = typeof state?.message === 'string' ? state.message : null;


  const handleSubmit: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const user = await login({ email: email.trim(), password, portal, code: needsCode ? code : undefined })

      if (user.role === "Admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate(customerReturnPath(state), { replace: true });
      }
    } catch (err) {
        if (isAxiosError(err)) {
          const status = err.response?.status
          const serverMessage = err.response?.data?.message
          if (err.response?.data?.code === 'ADMIN_MFA_REQUIRED') {
            setNeedsCode(true)
            setCode('')
          }

          if (status === 429) {
            setError(
              serverMessage ||
                'Too many login attempts. Please try again after 15 minutes.'
            )
          } else {
            setError(
              serverMessage ||
                'Unable to log in. Please check your connection and try again.'
            )
          }
        } else {
          setError('Something went wrong. Please try again.')
        }
      } finally {
        setIsSubmitting(false)
      }
  }

  return (
    <AuthShell
      standalone={isAdmin}
      panel={
        <>
          {isAdmin ? <ShieldCheck className="h-24 w-24" strokeWidth={1.5} aria-hidden="true" /> : <MachineArt className="w-44" />}
          <h2 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight">
            {isAdmin ? 'Grab24 administration' : 'Good to see you again.'}
          </h2>
          <p className="mt-4 text-lg text-white/90">
            {isAdmin ? 'Manage machines, customer enquiries and quotations securely.' : 'Log in to pick up where you left off.'}
          </p>
        </>
      }
    >
      {isAdmin && <div className="mb-8 lg:hidden"><Logo /></div>}
      <h1 className="text-3xl font-extrabold tracking-tight">{isAdmin ? 'Admin sign in' : 'Log in'}</h1>
      <p className="mt-2 text-sm text-fg-muted">
        {isAdmin ? 'Use your administrator account and authenticator.' : `Use your ${siteInfo.name} account.`}
      </p>

      {notice && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-lg border border-success-line bg-success-bg p-3 text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <p className="text-fg">{notice}</p>
        </div>
      )}

      {!notice && previousLocation && (
        <div className="mt-6 flex items-start gap-3 rounded-lg bg-surface-alt p-3 text-sm text-fg-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{isAdmin ? 'Please sign in as an administrator to continue.' : 'Please log in to continue.'}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setNeedsCode(false)
            setCode('')
          }}
          placeholder="you@example.com"
        />

        {needsCode && (
          <Input
            label="Authenticator code"
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            required
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
          />
        )}

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
        />

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Logging in...">
          {isAdmin ? 'Sign in to admin' : 'Log in'}
        </Button>
      </form>

      {isAdmin ? (
        <p className="mt-8 text-center text-sm text-fg-muted">
          <Link to="/" className="font-semibold text-accent hover:underline">Back to website</Link>
        </p>
      ) : <p className="mt-8 text-center text-sm text-fg-muted">
        Don't have an account?{' '}
        <Link to="/register" state={state} className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>}
    </AuthShell>
  )
}

export default LoginPage;
