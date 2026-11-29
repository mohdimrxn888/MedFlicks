import { Check, Copy, ShieldCheck, UserCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { Badge, Button, Card, CardHeader, PageHeader } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { dayOf, fmtDate } from '../lib/dates'
import type { Profile, Role } from '../lib/types'

const ROLE_LABEL: Record<Role, string> = { admin: 'Admin', viewer: 'Team viewer', pending: 'Pending approval' }

export function Team() {
  const { isAdmin, viewAsTeam, profile, user, refreshProfile } = useAuth()
  const { db, update } = useData()
  const toast = useToast()
  const [copied, setCopied] = useState(false)

  if (!isAdmin || viewAsTeam) return <Navigate to="/" replace />

  const me = db.profiles.find((p) => p.id === user?.id) ?? profile ?? null
  const others = db.profiles
    .filter((p) => p.id !== user?.id)
    .sort((a, b) => (a.role === 'pending' ? -1 : b.role === 'pending' ? 1 : a.created_at < b.created_at ? -1 : 1))
  const pending = others.filter((p) => p.role === 'pending')

  const setRole = async (p: Profile, role: Role) => {
    try {
      await update('profiles', p.id, { role })
      toast(role === 'viewer' ? `${p.full_name || p.email} can now view the tracker` : role === 'pending' ? 'Access removed' : `${p.full_name || p.email} is now an admin`)
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.origin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <PageHeader
        title="Team access"
        subtitle="Share the tracker link with the MedFlicks team. They create an account, you approve them here. Team viewers can see everything but can’t change anything."
        right={
          <Button icon={copied ? Check : Copy} onClick={copyLink}>
            {copied ? 'Link copied' : 'Copy tracker link'}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        {me && <MyProfile me={me} onSaved={refreshProfile} />}

        <Card>
          <CardHeader title="Members" subtitle={pending.length ? `${pending.length} waiting for approval` : `${others.length} other account${others.length === 1 ? '' : 's'}`} />
          {others.length ? (
            <ul className="divide-y divide-line">
              {others.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-fg">{p.full_name || '(no name)'}</span>
                      <Badge tone={p.role === 'pending' ? 'warn' : p.role === 'admin' ? 'brand' : 'good'}>{ROLE_LABEL[p.role]}</Badge>
                    </div>
                    <div className="truncate text-xs text-muted">
                      {p.email} · signed up {fmtDate(dayOf(p.created_at))}
                    </div>
                  </div>
                  {p.role === 'pending' && (
                    <Button size="sm" variant="primary" icon={UserCheck} onClick={() => setRole(p, 'viewer')}>
                      Approve
                    </Button>
                  )}
                  <select className="field h-8 w-auto py-0 text-xs" value={p.role} onChange={(e) => setRole(p, e.target.value as Role)} aria-label={`Access for ${p.email}`}>
                    <option value="viewer">Team viewer (read-only)</option>
                    <option value="admin">Admin (can edit)</option>
                    <option value="pending">No access</option>
                  </select>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-8 text-center text-sm text-muted">
              <ShieldCheck className="mx-auto mb-2 size-6 text-faint" />
              No one else has signed up yet. Send them the tracker link.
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
