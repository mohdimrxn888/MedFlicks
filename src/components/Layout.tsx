import {
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { ThemeToggle } from '../context/theme'
import { resetDemo } from '../lib/backend'
import { initials } from '../lib/format'
import { MEMBER_KIND, optLabel } from '../lib/options'
import { roleOf } from '../lib/roles'
import { useAppChrome } from '../lib/appChrome'
import { useCompact } from '../lib/useMedia'
import { Logo } from './Logo'
import { Sheet, SheetItem } from './Sheet'
import { cx, RoleDot, Spinner } from './ui'

interface NavTab {
  to: string
  label: string
  short?: string
  icon: LucideIcon
  color?: string
  end?: boolean
}

function useTabs() {
  const { isAdmin, isAmbassador, viewAsTeam } = useAuth()
  const amb = roleOf('amb')
  const growth = roleOf('growth')
  const orig = roleOf('orig')
  if (isAmbassador)
    return {
      primary: [
        { to: '/', label: 'My space', icon: Home, end: true },
        { to: '/originals', label: 'Originals', icon: orig.icon, color: orig.color },
        { to: '/discussion', label: 'Discussion', short: 'Chat', icon: MessagesSquare },
      ] as NavTab[],
      more: [] as NavTab[],
    }
  return {
    primary: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: amb.path, label: 'Ambassadors', icon: amb.icon, color: amb.color },
      { to: '/influencers', label: 'Influencers', icon: Sparkles },
      { to: '/discussion', label: 'Discussion', short: 'Chat', icon: MessagesSquare },
    ] as NavTab[],
    more: [
      { to: growth.path, label: 'Content & Growth', icon: growth.icon, color: growth.color },
      { to: orig.path, label: 'Originals', icon: orig.icon, color: orig.color },
      { to: '/report', label: 'Report', icon: FileText },
      ...(isAdmin && !viewAsTeam ? [{ to: '/team', label: 'Team', icon: ShieldCheck }] : []),
    ] as NavTab[],
  }
}

export function Layout() {
  const { profile, isAdmin, isAmbassador, viewAsTeam, setViewAsTeam, demo } = useAuth()
  const { db, error, reload } = useData()
  const owner = db.profiles.filter((p) => p.role === 'admin').sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0]
  const ownerName = owner?.full_name || (isAdmin ? profile?.full_name : '') || ''
  const location = useLocation()
  const { primary, more } = useTabs()
  const headerRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)
  useAppChrome(headerRef, navRef)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  // desktop: one row of tabs, in the order people use them
  const desktopTabs = isAmbassador ? primary : [primary[0], primary[1], primary[2], more[0], more[1], primary[3], ...more.slice(2)]

  return (
    <div className="min-h-dvh">
      <header ref={headerRef} className="pt-safe sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-xl print:hidden">
        {demo && (
          <div className="border-b border-warn/20 bg-warn/10 px-4 py-1.5 text-center text-xs text-warn">
            Demo mode — sample data only in this browser.{' '}
            <button
              className="cursor-pointer font-semibold underline"
              onClick={() => {
                resetDemo()
                window.location.href = '/'
              }}
            >
              Reset
            </button>
          </div>
        )}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:pt-3 lg:pb-0">
          <NavLink to="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Logo className="h-7 w-auto shrink-0 sm:h-8" />
            <div className="min-w-0 leading-tight">
              <div className="text-[15px] font-semibold tracking-tight text-fg">
                MedFlicks <span className="text-brand-hi">Tracker</span>
              </div>
              <div className="hidden truncate text-[11px] text-muted sm:block">
                {isAmbassador ? 'Ambassador & influencer space' : `Business development${ownerName ? ` · ${ownerName}` : ''}${owner?.title ? ` (${owner.title})` : ''}`}
              </div>
            </div>
          </NavLink>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu onRefresh={reload} />
          </div>
        </div>

        <nav className="scrollbar-thin mx-auto hidden max-w-7xl gap-0.5 overflow-x-auto px-3 pt-3 sm:px-5 lg:flex" aria-label="Sections">
          {desktopTabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cx('relative flex items-center gap-2 rounded-t-lg px-3 pt-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors', isActive ? 'text-fg' : 'text-muted hover:text-fg')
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

        {viewAsTeam && (
          <div className="border-t border-info/20 bg-info/10 px-4 py-1.5 text-center text-xs text-info">
            Previewing what your manager sees.{' '}
            <button className="cursor-pointer font-semibold underline" onClick={() => setViewAsTeam(false)}>
              Exit preview
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 lg:pb-10">
        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad-text">
            <span>Couldn’t load data: {error}</span>
            <button onClick={reload} className="cursor-pointer font-semibold underline">
              Try again
            </button>
          </div>
        )}
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      <BottomNav primary={primary} more={more} navRef={navRef} />
    </div>
  )
}

/** Phones & tablets: thumb-reachable tab bar fixed to the bottom of the screen. */
function BottomNav({ primary, more, navRef }: { primary: NavTab[]; more: NavTab[]; navRef: React.RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const inMore = more.some((t) => location.pathname.startsWith(t.to))
  const item = 'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[11px] font-medium transition-colors'

  return (
    <>
      <nav ref={navRef} className="bottom-nav pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/92 backdrop-blur-xl lg:hidden print:hidden" aria-label="Sections">
        <div className="mx-auto flex max-w-xl">
          {primary.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx(item, isActive ? 'text-fg' : 'text-muted')}>
              {({ isActive }) => (
                <>
                  <span className={cx('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-brand/15 text-brand-hi')}>
                    <t.icon className="size-5" />
                  </span>
                  <span className="max-w-full truncate px-0.5">{t.short ?? t.label}</span>
                </>
              )}
            </NavLink>
          ))}
          {more.length > 0 && (
            <button onClick={() => setOpen(true)} className={cx(item, 'cursor-pointer', inMore ? 'text-fg' : 'text-muted')} aria-haspopup="dialog">
              <span className={cx('grid h-7 w-12 place-items-center rounded-full', inMore && 'bg-brand/15 text-brand-hi')}>
                <Menu className="size-5" />
              </span>
              More
            </button>
          )}
        </div>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="More">
        {more.map((t) => (
          <SheetItem
            key={t.to}
            active={location.pathname.startsWith(t.to)}
            icon={t.color ? <RoleDot color={t.color} className="size-2.5" /> : <t.icon className="size-5" />}
            onClick={() => {
              setOpen(false)
              navigate(t.to)
            }}
          >
            {t.label}
          </SheetItem>
        ))}
      </Sheet>
    </>
  )
}

function UserMenu({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const { profile, user, isAdmin, isAmbassador, viewAsTeam, setViewAsTeam, signOut } = useAuth()
  const { db, loading } = useData()
  const compact = useCompact()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || compact) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, compact])

  const name = profile?.full_name || user?.email || ''
  const mine = isAmbassador ? db.ambassadors.find((a) => a.user_id === user?.id) : undefined
  const roleText = isAdmin ? 'Admin — you can add and edit everything' : isAmbassador ? optLabel(MEMBER_KIND, mine?.kind ?? 'ambassador') : 'Manager — view-only access'

  const items: Array<{ icon: ReactNode; label: string; run: () => void; danger?: boolean }> = [
    ...(isAdmin
      ? [{ icon: viewAsTeam ? <EyeOff className="size-5" /> : <Eye className="size-5" />, label: viewAsTeam ? 'Exit manager preview' : 'Preview as manager', run: () => setViewAsTeam(!viewAsTeam) }]
      : []),
    { icon: <RefreshCw className={cx('size-5', loading && 'animate-spin')} />, label: 'Refresh', run: () => void onRefresh() },
    { icon: <LogOut className="size-5" />, label: 'Sign out', run: () => void signOut(), danger: true },
  ]

  const head = (
    <div className="px-3 py-2">
      <div className="truncate text-sm font-medium text-fg">{profile?.full_name || 'Signed in'}</div>
      <div className="truncate text-xs text-muted">{user?.email}</div>
      <div className="mt-1.5 text-[11px] text-faint">{roleText}</div>
    </div>
  )

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-panel p-1 hover:bg-raised sm:py-1 sm:pr-2.5 sm:pl-1"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="grid size-7 place-items-center rounded-full bg-brand/15 text-[11px] font-semibold text-brand-text">{initials(name)}</span>
        <span className="hidden max-w-[10rem] truncate text-sm text-fg sm:block">{name}</span>
        <ChevronDown className="hidden size-4 text-muted sm:block" />
      </button>

      {compact ? (
        <Sheet open={open} onClose={() => setOpen(false)} title="Account">
          {head}
          <div className="my-1 h-px bg-line" />
          {items.map((i) => (
            <SheetItem key={i.label} icon={i.icon} danger={i.danger} onClick={() => (setOpen(false), i.run())}>
              {i.label}
            </SheetItem>
          ))}
        </Sheet>
      ) : (
        open && (
          <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-line-strong bg-raised p-1.5 shadow-2xl shadow-black/30">
            {head}
            <div className="my-1 h-px bg-line" />
            {items.map((i) => (
              <button
                key={i.label}
                className={cx('flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-hover [&_svg]:size-4 [&_svg]:text-muted', i.danger ? 'text-fg' : 'text-fg')}
                onClick={() => (setOpen(false), i.run())}
              >
                {i.icon}
                {i.label}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  )
}
