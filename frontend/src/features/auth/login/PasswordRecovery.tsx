import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { api } from '../../../lib/api'
import Button from '../../../components/ui/Button'
import Input from '../../../components/ui/Input'
import PasswordInput from '../../../components/ui/PasswordInput'

type Props = {
  portal: 'admin' | 'customer'
  token: string
  initialEmail: string
  onBack: () => void
}

export default function PasswordRecovery({ portal, token, initialEmail, onBack }: Props) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const navigate = useNavigate()
  const admin = portal === 'admin'
  const minimum = admin ? 14 : 8

  useEffect(() => {
    if (token) void navigate({ hash: '' }, { replace: true })
  }, [navigate, token])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (token && password !== confirm) return setError('Passwords do not match.')
    if (token && new TextEncoder().encode(password).length > 72) return setError('Use at most 72 UTF-8 bytes.')
    setError('')
    setBusy(true)
    try {
      if (token) await api.post('/auth/reset-password', { portal, token, password })
      else await api.post('/auth/forgot-password', { portal, email: email.trim() })
      setPassword('')
      setConfirm('')
      setDone(true)
    } catch (err) {
      setError((isAxiosError(err) && err.response?.data?.message) || 'Could not reach Grab24. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <h1 className="text-3xl font-extrabold tracking-tight">
      {done ? (token ? 'Password updated' : 'Check your email') : (token ? 'Choose a new password' : 'Forgot password?')}
    </h1>
    {done ? <p role="status" className="mt-4 text-fg-muted">
      {token ? 'Sign in with your new password.' : 'If this email matches an active account, you’ll receive a one-time link valid for 15 minutes. Check your spam folder too.'}
    </p> : <form onSubmit={submit} className="mt-6 space-y-5">
      {token ? <>
        <PasswordInput label="New password" hint={`Use at least ${minimum} characters.`} required minLength={minimum}
          autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordInput label="Confirm new password" required autoComplete="new-password"
          value={confirm} onChange={e => setConfirm(e.target.value)} />
      </> : <>
        <p className="text-sm text-fg-muted">Enter your {admin ? 'administrator' : 'customer'} email to request a password reset link.</p>
        <Input label="Email address" type="email" required maxLength={254} autoComplete="email"
          value={email} onChange={e => setEmail(e.target.value)} />
      </>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? 'Please wait…' : token ? 'Update password' : 'Email reset link'}
      </Button>
    </form>}
    {admin && <p className="mt-4 text-sm text-fg-muted">You’ll still need your authenticator to sign in.</p>}
    <button type="button" disabled={busy} onClick={onBack} className="mt-6 font-semibold text-accent hover:underline">Back to sign in</button>
  </>
}
