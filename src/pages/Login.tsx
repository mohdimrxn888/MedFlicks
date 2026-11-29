import { ArrowLeft, KeyRound, LoaderCircle, Mail } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, RoleDot, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { JOB_ROLES } from '../lib/roles'
import { supabase } from '../lib/supabase'

type Mode = 'signin' | 'signup' | 'forgot'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(204,25,50,0.28),transparent_55%),radial-gradient(ellipse_at_90%_90%,rgba(204,25,50,0.12),transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <img src="/logo-mark.png" alt="MedFlicks" className="h-12 w-auto self-start" />
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-fg">
              MedFlicks <span className="text-brand-hi">Tracker</span>
            </h1>
            <p className="mt-3 max-w-md text-base text-muted">
              One place to see business-development work, week by week and month by month.
            </p>
            <div className="mt-8 space-y-3">
              {JOB_ROLES.map((r) => (
                <div key={r.key} className="flex items-start gap-3 rounded-xl border border-line bg-panel/70 px-4 py-3 backdrop-blur">
                  <RoleDot color={r.color} className="mt-1.5" />
                  <div>
                    <div className="text-sm font-medium text-fg">{r.name}</div>
                    <div className="text-xs text-muted">{r.summary}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-faint">Internal tool · access is approved by the admin</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src="/logo-mark.png" alt="MedFlicks" className="h-9 w-auto" />
            <div className="text-lg font-semibold text-fg">
              MedFlicks <span className="text-brand-hi">Tracker</span>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

export function Login() {
  const { demo, demoSignIn } = useAuth()
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const go = (m: Mode) => {
    setMode(m)
    setError(null)
    setNotice(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (demo) return demoSignIn()
    if (!supabase) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (!data.session) setNotice('Account created. Check your inbox to confirm your email, then sign in.')
        else toast('Account created')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
        if (error) throw error
        setNotice('If that email has an account, a reset link is on its way.')
      }
    } catch (err) {
      const msg = friendlyError(err)
      setError(/invalid login credentials/i.test(msg) ? 'Wrong email or password.' : /email not confirmed/i.test(msg) ? 'Please confirm your email first — check your inbox.' : msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      {mode === 'forgot' ? (
        <button onClick={() => go('signin')} className="mb-4 flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" /> Back to sign in
        </button>
      ) : (
        <div className="mb-6 grid grid-cols-2 rounded-lg border border-line-strong bg-panel p-1">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => go(m)}
              className={cx('cursor-pointer rounded-md py-1.5 text-sm font-medium transition-colors', mode === m ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-muted hover:text-fg')}
            >
              {m === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>
      )}

      <h2 className="text-xl font-semibold text-fg">{mode === 'signin' ? 'Welcome back' : mode === 'signup' ? 'Request access' : 'Reset your password'}</h2>
      <p className="mt-1 text-sm text-muted">
        {mode === 'signin'
          ? 'Sign in to view the MedFlicks work tracker.'
          : mode === 'signup'
            ? 'MedFlicks team members: create an account, then the admin approves your access.'
            : 'We’ll email you a link to set a new password.'}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {demo ? (
          <p className="rounded-lg border border-warn/25 bg-warn/10 px-3 py-2.5 text-sm text-warn">
            Demo mode: no Supabase keys found, so sign-in is simulated with sample data.
          </p>
        ) : (
          <>
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="name">
                  Full name
                </label>
                <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="email">
                Email
              </label>
              <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            {mode !== 'forgot' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-medium text-muted" htmlFor="password">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button type="button" onClick={() => go('forgot')} className="cursor-pointer text-xs text-brand-hi hover:underline">
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="password"
                  type="password"
                  className="field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === 'signup' ? 8 : undefined}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                />
                {mode === 'signup' && <p className="mt-1 text-[11px] text-faint">At least 8 characters.</p>}
              </div>
            )}
          </>
        )}

        {error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad-text">{error}</p>}
        {notice && (
          <p className="flex items-start gap-2 rounded-lg border border-good/30 bg-good/10 px-3 py-2 text-sm text-good-text">
            <Mail className="mt-0.5 size-4 shrink-0" />
            {notice}
          </p>
        )}

        <Button type="submit" variant="primary" className="h-10 w-full" loading={busy}>
          {demo ? 'Enter demo' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
        </Button>
      </form>
    </AuthShell>
  )
}

export function ResetPassword() {
  const { finishRecovery } = useAuth()
  const toast = useToast()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (pw !== pw2) return setError('Passwords don’t match.')
    setBusy(true)
    setError(null)
    const { error } = await supabase!.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setError(friendlyError(error))
    toast('Password updated')
    finishRecovery()
  }

  return (
    <AuthShell>
      <div className="mb-4 grid size-11 place-items-center rounded-xl bg-brand/15 text-brand-hi">
        <KeyRound className="size-5" />
      </div>
      <h2 className="text-xl font-semibold text-fg">Set a new password</h2>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input type="password" className="field" placeholder="New password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        <input type="password" className="field" placeholder="Repeat new password" minLength={8} required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
        {error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad-text">{error}</p>}
        <Button type="submit" variant="primary" className="h-10 w-full" loading={busy}>
          Update password
        </Button>
      </form>
    </AuthShell>
  )
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-4">
        <img src="/logo-mark.png" alt="MedFlicks" className="h-10 w-auto opacity-90" />
        <LoaderCircle className="size-5 animate-spin text-muted" />
      </div>
    </div>
  )
}
