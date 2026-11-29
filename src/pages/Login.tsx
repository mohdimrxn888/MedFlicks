import { Logo } from '../components/Logo'
import { ArrowLeft, Check, Clapperboard, Eye, EyeOff, KeyRound, LoaderCircle, Mail, MessagesSquare, ShieldCheck, Sparkles, Users, Workflow, Zap, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { CountryPicker } from '../components/CountryPicker'
import { Button, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { ThemeToggle } from '../context/theme'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { yearsFor } from '../lib/countries'
import { supabase } from '../lib/supabase'
import type { SignupAs } from '../lib/types'

type Mode = 'signin' | 'signup' | 'forgot'

// demo-only accounts (ids match src/lib/demo.ts; kept here so sample data never ships in production)
const DEMO_ACCOUNTS = [
  { id: 'demo-admin', label: 'Admin (you)' },
  { id: 'demo-viewer', label: 'Manager (view-only)' },
  { id: 'demo-amb', label: 'Campus ambassador' },
  { id: 'demo-inf', label: 'Influencer' },
]

export function AuthShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const points: Array<[LucideIcon, string]> = [
    [Workflow, 'Log your campus work and the reels you post'],
    [Clapperboard, 'Join MedFlicks Originals sessions on Google Meet'],
    [MessagesSquare, 'Chat and share myth & reaction videos with the team'],
  ]
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="absolute top-4 right-4 z-10 hidden lg:block">
        <ThemeToggle />
      </div>
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(204,25,50,0.26),transparent_55%),radial-gradient(ellipse_at_90%_90%,rgba(204,25,50,0.1),transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo className="h-12 w-auto self-start" />
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-fg">
              MedFlicks <span className="text-brand-hi">Tracker</span>
            </h1>
            <p className="mt-3 max-w-md text-base text-muted">Campus ambassadors, influencers and the MedFlicks team, in one place.</p>
            <ul className="mt-8 space-y-3">
              {points.map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-3 rounded-xl border border-line bg-panel/70 px-4 py-3 text-sm text-fg backdrop-blur">
                  <Icon className="size-4 shrink-0 text-brand-hi" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-faint">medflicks.in</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col lg:items-center lg:justify-center lg:px-5 lg:py-14">
        {/* phones & tablets: compact branded header */}
        <div className="pt-safe relative overflow-hidden lg:hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(204,25,50,0.28),transparent_65%)]" />
          <div className="relative mx-auto flex max-w-lg items-center justify-between px-5 pt-4">
            <Logo className="h-8 w-auto" />
            <ThemeToggle className="size-10" />
          </div>
          <div className="relative mx-auto max-w-lg px-5 pt-5 pb-6">
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-fg">
              MedFlicks <span className="text-brand-hi">Tracker</span>
            </h1>
            <p className="mt-1.5 text-[15px] text-muted">Campus ambassadors, influencers and the MedFlicks team, in one place.</p>
          </div>
        </div>
        <div className={cx('mx-auto w-full max-w-lg px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] lg:px-0 lg:pb-0', wide ? 'lg:max-w-lg' : 'lg:max-w-sm')}>{children}</div>
      </div>
    </div>
  )
}

const JOIN_AS: Array<{ value: SignupAs; label: string; hint: string; icon: LucideIcon; color: string }> = [
  { value: 'ambassador', label: 'Campus Ambassador', hint: 'Promote MedFlicks in your college', icon: Users, color: 'var(--color-role-amb)' },
  { value: 'influencer', label: 'Influencer', hint: 'Create reels with MedFlicks', icon: Sparkles, color: 'var(--color-brand-hi)' },
  { value: 'both', label: 'Ambassador + Influencer', hint: 'Do both', icon: Zap, color: 'var(--color-violet)' },
  { value: 'admin', label: 'Admin / MedFlicks team', hint: 'Needs approval', icon: ShieldCheck, color: 'var(--color-muted)' },
]

const label = 'mb-1.5 block text-[13px] font-medium text-muted sm:text-xs'

export function Login() {
  const { demo, demoSignIn, demoSignUp } = useAuth()
  const toast = useToast()
  const location = useLocation()
  const joining = location.pathname.startsWith('/join')
  const [mode, setMode] = useState<Mode>(joining ? 'signup' : 'signin')
  const [as, setAs] = useState<SignupAs>((new URLSearchParams(location.search).get('as') as SignupAs) || 'ambassador')
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', country: '', year: '', college: '', city: '', instagram: '' })
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v, ...(k === 'country' && !yearsFor(v).includes(s.year) ? { year: '' } : {}) }))
  const member = as !== 'admin'

  const go = (m: Mode) => {
    setMode(m)
    setError(null)
    setNotice(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (mode === 'signup' && member && !f.country) return setError('Please choose the country where you study.')
    const meta: Record<string, string> =
      mode === 'signup'
        ? {
            full_name: f.name.trim(),
            signup_as: as,
            ...(member
              ? { phone: f.phone.trim(), country: f.country, year_of_study: f.year, college_name: f.college.trim(), college_city: f.city.trim(), instagram: f.instagram.trim() }
              : {}),
          }
        : {}
    setBusy(true)
    try {
      if (demo) {
        if (mode === 'signup') await demoSignUp(f.email.trim(), f.password, meta)
        else demoSignIn('demo-admin')
        return
      }
      if (!supabase) return
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: f.email.trim(),
          password: f.password,
          options: { data: meta, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (data.user && !data.user.identities?.length) throw { message: 'User already registered' }
        if (!data.session) setNotice('Account created. Check your inbox to confirm your email, then sign in.')
        else toast('Account created')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: window.location.origin })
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

  const years = yearsFor(f.country)

  return (
    <AuthShell wide={mode === 'signup'}>
      {mode === 'forgot' ? (
        <button onClick={() => go('signin')} className="mb-4 -ml-1 flex min-h-11 cursor-pointer items-center gap-1.5 px-1 text-[15px] text-muted hover:text-fg sm:min-h-0 sm:text-sm">
          <ArrowLeft className="size-4" /> Back to sign in
        </button>
      ) : (
        <div className="mb-6 grid grid-cols-2 rounded-xl border border-line-strong bg-panel p-1">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => go(m)}
              className={cx('cursor-pointer rounded-lg py-2.5 text-[15px] font-medium transition-colors sm:py-1.5 sm:text-sm', mode === m ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-muted hover:text-fg')}
            >
              {m === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>
      )}

      <h2 className="text-[22px] font-semibold text-fg sm:text-xl">{mode === 'signin' ? 'Welcome back' : mode === 'signup' ? 'Join MedFlicks' : 'Reset your password'}</h2>
      <p className="mt-1 text-[15px] text-muted sm:text-sm">
        {mode === 'signin' ? 'Sign in to continue.' : mode === 'signup' ? 'Pick how you’re joining. Ambassadors and influencers get in straight away.' : 'We’ll email you a link to set a new password.'}
      </p>

      {demo && mode === 'signin' && (
        <div className="mt-6 rounded-xl border border-warn/25 bg-warn/10 p-3">
          <p className="text-sm text-warn">Demo mode — pick who to sign in as:</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <Button key={a.id} size="sm" onClick={() => demoSignIn(a.id)}>
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === 'signup' && (
          <fieldset>
            <legend className={label}>I’m joining as</legend>
            <div className="grid grid-cols-2 gap-2">
              {JOIN_AS.map((o) => (
                <button
                  type="button"
                  key={o.value}
                  onClick={() => setAs(o.value)}
                  aria-pressed={as === o.value}
                  className={cx(
                    'relative flex min-h-[5.5rem] cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors active:scale-[0.98]',
                    as === o.value ? 'border-brand/70 bg-brand/[0.07] ring-1 ring-brand/40' : 'border-line-strong bg-panel hover:bg-raised',
                  )}
                >
                  <o.icon className="size-4" style={{ color: o.color }} />
                  <span className="pr-4 text-sm leading-snug font-medium text-fg">{o.label}</span>
                  <span className="text-xs text-muted sm:text-[11px]">{o.hint}</span>
                  {as === o.value && <Check className="absolute top-2.5 right-2.5 size-4 text-brand-hi" />}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {mode === 'signup' && (
          <div>
            <label className={label} htmlFor="name">
              Full name
            </label>
            <input id="name" className="field" value={f.name} onChange={(e) => set('name')(e.target.value)} required autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
          </div>
        )}

        {mode === 'signup' && member && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="country">
                  Country of study <span className="text-brand-hi">*</span>
                </label>
                <CountryPicker id="country" value={f.country} onChange={set('country')} required />
              </div>
              <div>
                <label className={label} htmlFor="year">
                  Year of study
                </label>
                <select id="year" className="field" value={f.year} onChange={(e) => set('year')(e.target.value)} required disabled={!f.country}>
                  <option value="">{f.country ? 'Select year' : 'Choose country first'}</option>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={label} htmlFor="college">
                College / university
              </label>
              <input id="college" className="field" value={f.college} onChange={(e) => set('college')(e.target.value)} required placeholder="e.g. Tashkent Medical Academy" autoCapitalize="words" enterKeyHint="next" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="city">
                  City
                </label>
                <input id="city" className="field" value={f.city} onChange={(e) => set('city')(e.target.value)} required autoComplete="address-level2" autoCapitalize="words" enterKeyHint="next" />
              </div>
              <div>
                <label className={label} htmlFor="phone">
                  WhatsApp number
                </label>
                <input id="phone" type="tel" className="field" value={f.phone} onChange={(e) => set('phone')(e.target.value)} required placeholder="+91 98765 43210" autoComplete="tel" inputMode="tel" enterKeyHint="next" />
              </div>
            </div>
            <div>
              <label className={label} htmlFor="instagram">
                Instagram {as === 'ambassador' && <span className="text-faint">(optional)</span>}
              </label>
              <input id="instagram" className="field" value={f.instagram} onChange={(e) => set('instagram')(e.target.value)} required={as !== 'ambassador'} placeholder="@yourhandle or profile link" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
            </div>
          </>
        )}

        {(mode !== 'signin' || !demo) && (
          <div>
            <label className={label} htmlFor="email">
              Email
            </label>
            <input id="email" type="email" className="field" value={f.email} onChange={(e) => set('email')(e.target.value)} required autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint={mode === 'forgot' ? 'send' : 'next'} />
          </div>
        )}
        {mode !== 'forgot' && (mode === 'signup' || !demo) && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-[13px] font-medium text-muted sm:text-xs" htmlFor="password">
                Password
              </label>
              {mode === 'signin' && (
                <button type="button" onClick={() => go('forgot')} className="-my-2 cursor-pointer py-2 text-[13px] text-brand-hi hover:underline sm:text-xs">
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                className="field pr-12"
                value={f.password}
                onChange={(e) => set('password')(e.target.value)}
                required
                minLength={mode === 'signup' ? 8 : undefined}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted hover:text-fg"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
            {mode === 'signup' && <p className="mt-1 text-[11px] text-faint">At least 8 characters.</p>}
          </div>
        )}

        {mode === 'signup' && !member && (
          <p className="rounded-lg border border-info/25 bg-info/10 px-3 py-2.5 text-sm text-info">Admin accounts are approved by the tracker owner before they can see anything.</p>
        )}

        {error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad-text">{error}</p>}
        {notice && (
          <p className="flex items-start gap-2 rounded-lg border border-good/30 bg-good/10 px-3 py-2 text-sm text-good-text">
            <Mail className="mt-0.5 size-4 shrink-0" />
            {notice}
          </p>
        )}

        {!(demo && mode === 'signin') && (
          <Button type="submit" variant="primary" className="h-12 w-full text-[15px] sm:h-10 sm:text-sm" loading={busy}>
            {mode === 'signin' ? 'Sign in' : mode === 'signup' ? (member ? 'Create account & join' : 'Request admin access') : 'Send reset link'}
          </Button>
        )}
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
        <Button type="submit" variant="primary" className="h-12 w-full text-[15px] sm:h-10 sm:text-sm" loading={busy}>
          Update password
        </Button>
      </form>
    </AuthShell>
  )
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-4">
        <Logo className="h-10 w-auto opacity-90" />
        <LoaderCircle className="size-5 animate-spin text-muted" />
      </div>
    </div>
  )
}
