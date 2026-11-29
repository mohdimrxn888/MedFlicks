import { ChevronDown, Eye, EyeOff, FileText, LayoutDashboard, LogOut, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { resetDemo } from '../lib/backend'
import { initials } from '../lib/format'
import { JOB_ROLES } from '../lib/roles'
import { cx, RoleDot } from './ui'

export function Layout() {
  const { profile, isAdmin, viewAsTeam, setViewAsTeam, demo } = useAuth()
  const { db, error, reload } = useData()
  const owner = db.profiles.filter((p) => p.role === 'admin').sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0]
  const ownerName = owner?.full_name || (isAdmin ? profile?.full_name : '') || ''
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  const tabs = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, color: null as string | null, end: true },
    ...JOB_ROLES.map((r) => ({ to: r.path, label: r.name, icon: r.icon, color: r.color, end: false })),
    { to: '/report', label: 'Report', icon: FileText, color: null, end: false },
    ...(isAdmin && !viewAsTeam ? [{ to: '/team', label: 'Team access', icon: ShieldCheck, color: null, end: false }] : []),
  ]

  return (
    <div className="min-h-screen">
      {demo && (
        <div className="border-b border-warn/20 bg-warn/10 px-4 py-2 text-center text-xs text-warn print:hidden">
          Demo mode — sample data saved only in this browser. Add your Supabase keys to <code className="font-mono">.env.local</code> to go live.{' '}
          <button
            className="cursor-pointer font-semibold underline"
            onClick={() => {
              resetDemo()
              window.location.href = '/'
            }}
          >
            Reset sample data
          </button>
        </div>
      )}
      {viewAsTeam && (
        <div className="border-b border-info/20 bg-info/10 px-4 py-2 text-center text-xs text-info print:hidden">
          You’re previewing what the MedFlicks team sees (read-only).{' '}
          <button className="cursor-pointer font-semibold underline" onClick={() => setViewAsTeam(false)}>
            Exit preview
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
          <NavLink to="/" className="flex min-w-0 items-center gap-3">
            <img src="/logo-mark.png" alt="MedFlicks" className="h-8 w-auto shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="text-[15px] font-semibold tracking-tight text-fg">
                MedFlicks <span className="text-brand-hi">Tracker</span>
              </div>
              <div className="truncate text-[11px] text-muted">
                Business development{ownerName ? ` · ${ownerName}` : ''}
                {owner?.title ? ` (${owner.title})` : ''}
              </div>
            </div>
          </NavLink>
          <UserMenu onRefresh={reload} />
        </div>

        <nav className="scrollbar-thin mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 pt-3 sm:px-5" aria-label="Roles">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cx(
                  'relative flex items-center gap-2 rounded-t-lg px-3 pt-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors',
                  isActive ? 'text-fg' : 'text-muted hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {t.color ? <RoleDot color={t.color} /> : <t.icon className="size-4" />}
                  {t.label}
                  {isActive && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad-text">
            <span>Couldn’t load data: {error}</span>
            <button onClick={reload} className="cursor-pointer font-semibold underline">
              Try again
            </button>
          </div>
        )}
        <Outlet />
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-10 text-xs text-faint sm:px-6 print:hidden">
        MedFlicks Tracker · internal work log for the MedFlicks team
      </footer>
    </div>
  )
}

function UserMenu({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const { profile, user, isAdmin, viewAsTeam, setViewAsTeam, signOut } = useAuth()
  const { loading } = useData()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const name = profile?.full_name || user?.email || ''
  const item = 'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-fg hover:bg-hover'

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-panel py-1 pr-2.5 pl-1 hover:bg-raised" aria-expanded={open}>
        <span className="grid size-7 place-items-center rounded-full bg-brand/20 text-[11px] font-semibold text-[#ff8a98]">{initials(name)}</span>
        <span className="hidden max-w-[10rem] truncate text-sm text-fg sm:block">{name}</span>
        <ChevronDown className="size-4 text-muted" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-line-strong bg-raised p-1.5 shadow-2xl shadow-black/60">
          <div className="px-2.5 py-2">
            <div className="truncate text-sm font-medium text-fg">{profile?.full_name || 'Signed in'}</div>
            <div className="truncate text-xs text-muted">{user?.email}</div>
            <div className="mt-1.5 text-[11px] text-faint">
              {isAdmin ? 'Admin — you can add and edit everything' : 'Team viewer — read-only access'}
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {isAdmin && (
            <button className={item} onClick={() => (setViewAsTeam(!viewAsTeam), setOpen(false))}>
              {viewAsTeam ? <EyeOff className="size-4 text-muted" /> : <Eye className="size-4 text-muted" />}
              {viewAsTeam ? 'Exit team preview' : 'Preview as team (read-only)'}
            </button>
          )}
          <button className={item} onClick={() => (onRefresh(), setOpen(false))}>
            <RefreshCw className={cx('size-4 text-muted', loading && 'animate-spin')} /> Refresh data
          </button>
          <button className={item} onClick={() => signOut()}>
            <LogOut className="size-4 text-muted" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}
