import { Search, ShieldCheck, UserCheck } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { InviteButton } from '../components/Invite'
import { Badge, Button, Card, CardHeader, Chips, PageHeader } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { dayOf, fmtDate } from '../lib/dates'
import { PERSON_ROLE } from '../lib/options'
import type { Profile, Role } from '../lib/types'

const ROLE_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: 'admin', label: 'Admin (can edit)' },
  { value: 'viewer', label: 'Manager (view-only)' },
  { value: 'ambassador', label: 'Ambassador / influencer' },
  { value: 'pending', label: 'No access' },
]
const TONE: Record<Role, 'warn' | 'brand' | 'info' | 'good'> = { pending: 'warn', admin: 'brand', viewer: 'info', ambassador: 'good' }

type Group = 'waiting' | 'staff' | 'members' | 'all'

export function Team() {
  const { isAdmin, viewAsTeam, profile, user, refreshProfile } = useAuth()
  const { db, update } = useData()
  const toast = useToast()
  const [q, setQ] = useState('')
  const others = useMemo(() => db.profiles.filter((p) => p.id !== user?.id), [db.profiles, user?.id])
  const waiting = others.filter((p) => p.role === 'pending')
  const [group, setGroup] = useState<Group>(waiting.length ? 'waiting' : 'all')

  if (!isAdmin || viewAsTeam) return <Navigate to="/" replace />

  const me = db.profiles.find((p) => p.id === user?.id) ?? profile ?? null
  const kindOf = (p: Profile) => db.ambassadors.find((a) => a.user_id === p.id)?.kind
  const label = (p: Profile) => (p.role === 'ambassador' ? PERSON_ROLE[kindOf(p) ?? 'ambassador'] : PERSON_ROLE[p.role])

  const needle = q.trim().toLowerCase()
  const shown = others
    .filter((p) => (group === 'waiting' ? p.role === 'pending' : group === 'staff' ? p.role === 'admin' || p.role === 'viewer' : group === 'members' ? p.role === 'ambassador' : true))
    .filter((p) => !needle || `${p.full_name} ${p.email}`.toLowerCase().includes(needle))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))

  const setRole = async (p: Profile, role: Role) => {
    try {
      await update('profiles', p.id, { role })
      const who = p.full_name || p.email
      toast(
        role === 'admin'
          ? `${who} is now an admin`
          : role === 'viewer'
            ? `${who} can now view everything (manager)`
            : role === 'ambassador'
              ? `${who} is now an ambassador / influencer`
              : `${who} no longer has access`,
      )
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Team"
        subtitle="Who can sign in and what they can see. Ambassadors and influencers join instantly from the Invite link; admin requests wait for you here."
        right={<InviteButton variant="primary" />}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-5">
          {me && <MyProfile me={me} onSaved={refreshProfile} />}
          <Card className="h-fit">
            <CardHeader title="What each role can do" />
            <dl className="space-y-3 px-5 py-4 text-sm">
              {[
                ['Admin', 'Adds and edits everything, approves people.'],
                ['Manager', 'Sees the whole tracker and reports. Can’t change anything.'],
                ['Ambassador / influencer', 'Own space: logs work and reels, sees announcements, Originals and Discussion.'],
                ['No access', 'Can sign in but sees nothing (e.g. waiting for approval).'],
              ].map(([t, d]) => (
                <div key={t}>
                  <dt className="font-medium text-fg">{t}</dt>
                  <dd className="text-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <Card className="max-lg:order-first">
          <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <Chips<Group>
              value={group}
              onChange={setGroup}
              options={[
                { value: 'waiting', label: 'Waiting', count: waiting.length },
                { value: 'staff', label: 'Admins & managers', count: others.filter((p) => p.role === 'admin' || p.role === 'viewer').length },
                { value: 'members', label: 'Ambassadors & influencers', count: others.filter((p) => p.role === 'ambassador').length },
                { value: 'all', label: 'All', count: others.length },
              ]}
            />
            {others.length > 8 && (
              <div className="relative sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
                <input className="field h-9 pl-9" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            )}
          </div>
          {shown.length ? (
            <ul className="divide-y divide-line">
              {shown.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-fg">{p.full_name || '(no name)'}</span>
                      <Badge tone={TONE[p.role]}>{label(p)}</Badge>
                      {p.role === 'pending' && p.requested_role === 'admin' && <Badge tone="info">Asked for admin access</Badge>}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {p.email} · joined {fmtDate(dayOf(p.created_at))}
                    </div>
                  </div>
                  {p.role === 'pending' && (
                    <Button size="sm" variant="primary" icon={UserCheck} onClick={() => setRole(p, p.requested_role === 'admin' || !p.requested_role ? 'admin' : 'ambassador')}>
                      Approve{p.requested_role === 'admin' || !p.requested_role ? ' as admin' : ''}
                    </Button>
                  )}
                  <select className="field h-8 w-auto py-0 text-xs" value={p.role} onChange={(e) => setRole(p, e.target.value as Role)} aria-label={`Access for ${p.email}`}>
                    {ROLE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-muted">
              <ShieldCheck className="mx-auto mb-2 size-6 text-faint" />
              {group === 'waiting' ? 'No one is waiting for approval.' : 'No one here yet. Send the Invite link.'}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}

function MyProfile({ me, onSaved }: { me: Profile; onSaved: () => Promise<void> }) {
  const { update } = useData()
  const toast = useToast()
  const [name, setName] = useState(me.full_name)
  const [title, setTitle] = useState(me.title || 'Business Developer')
  const [busy, setBusy] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await update('profiles', me.id, { full_name: name.trim(), title: title.trim() })
      await onSaved()
      toast('Profile saved')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="h-fit">
      <CardHeader title="Your profile" subtitle="Shown in the header and on reports" />
      <form onSubmit={save} className="space-y-4 px-5 py-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="me-name">
            Full name
          </label>
          <input id="me-name" className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="me-title">
            Title
          </label>
          <input id="me-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Business Developer" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-faint">{me.email}</span>
          <Button type="submit" variant="primary" loading={busy}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  )
}
