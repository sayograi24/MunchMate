import { useState, type FormEventHandler } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { ArrowLeft, CheckCircle2, Info, ShieldCheck, Smartphone } from 'lucide-react'
import AuthShell from '../../../components/layout/AuthShell'
import MachineArt from '../../../components/common/MachineArt'
import AuthenticatorCode from './AuthenticatorCode'
import PasswordRecovery from './PasswordRecovery'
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
  const [recovery, setRecovery] = useState(() => new URLSearchParams(location.hash.slice(1)).get('reset'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(''))
  const code = digits.join('')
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
    if (isSubmitting || (needsCode && code.length !== 6)) return
    setError('')
    setIsSubmitting(true)

    try {
      const user = await login({ email: email.trim(), password, portal, code: needsCode ? code : undefined })
      setPassword('')
      setDigits(Array(6).fill(''))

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
            setDigits(Array(6).fill(''))
            // The first MFA challenge is the expected next step, not a login error.
            if (needsCode) setError(serverMessage || 'That code did not match. Try a fresh code from your authenticator.')
            return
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
      {recovery !== null ? (
        <PasswordRecovery portal={portal} token={recovery} initialEmail={email}
          onBack={() => setRecovery(null)} />
      ) : <>
      {needsCode && (
        <div className="mb-5 flex items-center gap-3 text-sm font-semibold text-fg-muted">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-bg text-success"><Smartphone className="h-6 w-6" aria-hidden="true" /></span>
          Step 2 of 2 · Security verification
        </div>
      )}
      <h1 className="text-3xl font-extrabold tracking-tight">{needsCode ? 'Enter verification code' : isAdmin ? 'Admin sign in' : 'Log in'}</h1>
      <p className="mt-2 text-sm text-fg-muted">
        {needsCode ? 'Open the authenticator app on your phone and enter the current six-digit code for Grab24.' : isAdmin ? 'Use your administrator account and authenticator.' : `Use your ${siteInfo.name} account.`}
      </p>

      {needsCode && (
        <div role="status" className="mt-6 flex items-start gap-3 rounded-lg border border-success-line bg-success-bg p-3 text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <div className="min-w-0"><p className="font-semibold text-fg">Password verified</p><p className="break-all text-fg-muted">{email.trim()}</p></div>
        </div>
      )}

      {!needsCode && notice && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-lg border border-success-line bg-success-bg p-3 text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <p className="text-fg">{notice}</p>
        </div>
      )}

      {!needsCode && !notice && previousLocation && (
        <div className="mt-6 flex items-start gap-3 rounded-lg bg-surface-alt p-3 text-sm text-fg-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{isAdmin ? 'Please sign in as an administrator to continue.' : 'Please log in to continue.'}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {!needsCode && <>
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          disabled={isSubmitting}
          required
          maxLength={254}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setNeedsCode(false)
            setDigits(Array(6).fill(''))
          }}
          placeholder="you@example.com"
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          disabled={isSubmitting}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
        />
        <div className="text-right">
          <button type="button" disabled={isSubmitting} className="text-sm font-semibold text-accent hover:underline"
            onClick={() => { setPassword(''); setError(''); setRecovery('') }}>
            Forgot password?
          </button>
        </div>
        </>}

        {needsCode && (
          <AuthenticatorCode key={error ? "retry" : "entry"} digits={digits} onChange={setDigits} readOnly={isSubmitting} />
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting} disabled={needsCode && code.length !== 6} loadingText={needsCode ? 'Verifying code...' : 'Logging in...'}>
          {needsCode ? 'Verify & sign in' : isAdmin ? 'Sign in to admin' : 'Log in'}
        </Button>
        {needsCode && (
          <Button type="button" variant="ghost" fullWidth disabled={isSubmitting} onClick={() => {
            setNeedsCode(false)
            setPassword('')
            setDigits(Array(6).fill(''))
            setError('')
          }}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to sign in</Button>
        )}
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
      </>}
    </AuthShell>
  )
}

export default LoginPage;
