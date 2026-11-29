import { Clock, Database, LogOut, RefreshCw, Settings } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/ui'
import { useAuth } from '../context/auth'
import { AuthShell } from './Login'

export function PendingApproval() {
  const { user, profile, signOut, refreshProfile } = useAuth()
  const [busy, setBusy] = useState(false)
  const asked = profile?.requested_role === 'admin'
  return (
    <AuthShell>
      <div className="mb-4 grid size-11 place-items-center rounded-xl bg-warn/10 text-warn">
        <Clock className="size-5" />
      </div>
      <h2 className="text-xl font-semibold text-fg">{asked ? 'Admin request sent' : 'Waiting for approval'}</h2>
      <p className="mt-2 text-sm text-muted">
        Your account <span className="text-fg">{user?.email}</span> is set up.{' '}
        {asked
          ? 'The tracker owner needs to approve your admin access — you’ll get in as soon as they do.'
          : 'An admin needs to give you access. Ask them to approve you on the Team page.'}
      </p>
      <div className="mt-6 flex gap-2">
        <Button
          variant="primary"
          icon={RefreshCw}
          loading={busy}
          onClick={async () => {
            setBusy(true)
            await refreshProfile()
            setBusy(false)
          }}
        >
          Check again
        </Button>
        <Button variant="ghost" icon={LogOut} onClick={signOut}>
          Sign out
        </Button>
      </div>
    </AuthShell>
  )
}

export function SetupIncomplete() {
  const { signOut, profileError, refreshProfile } = useAuth()
  return (
    <AuthShell>
      <div className="mb-4 grid size-11 place-items-center rounded-xl bg-bad/10 text-bad-text">
        <Database className="size-5" />
      </div>
      <h2 className="text-xl font-semibold text-fg">Database setup isn’t finished</h2>
      <p className="mt-2 text-sm text-muted">
        You’re signed in, but no profile was found for your account. The database migration (<code className="text-fg">supabase/migrations</code>) probably hasn’t been
        applied yet — run it in the Supabase SQL Editor, then press “Check again”.
      </p>
      {profileError && <p className="mt-3 rounded-lg border border-line-strong bg-raised px-3 py-2 text-xs text-muted">{profileError}</p>}
      <div className="mt-6 flex gap-2">
        <Button variant="primary" icon={RefreshCw} onClick={refreshProfile}>
          Check again
        </Button>
        <Button variant="ghost" icon={LogOut} onClick={signOut}>
          Sign out
        </Button>
      </div>
    </AuthShell>
  )
}

export function Misconfigured() {
  return (
    <AuthShell>
      <div className="mb-4 grid size-11 place-items-center rounded-xl bg-bad/10 text-bad-text">
        <Settings className="size-5" />
      </div>
      <h2 className="text-xl font-semibold text-fg">Not connected to Supabase</h2>
      <p className="mt-2 text-sm text-muted">
        This deployment is missing <code className="text-fg">VITE_SUPABASE_URL</code> and <code className="text-fg">VITE_SUPABASE_ANON_KEY</code>. Add them to
        the hosting environment variables and redeploy.
      </p>
    </AuthShell>
  )
}
