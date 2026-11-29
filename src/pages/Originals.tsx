import { format, parseISO } from 'date-fns'
import { CalendarPlus, Check, ChevronDown, Clapperboard, ExternalLink, Film, MessagesSquare, Pencil, Plus, UserPlus, Video, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { WhatsAppButton } from '../components/Contact'
import { FormModal, type FormSpec } from '../components/RecordForm'
import { PeriodPicker } from '../components/PeriodPicker'
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Spinner, Stat, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { useToast } from '../context/toast'
import { addDaysIso, fmtDate, inRange, relDays, todayIso } from '../lib/dates'
import { num, safeUrl } from '../lib/format'
import { GUEST_FIELDS, SESSION_FIELDS } from '../lib/forms'
import { originalsMetrics, reelMetrics } from '../lib/metrics'
import { APPROVAL, GUEST_STATUS, optLabel, optTone, SESSION_STATUS } from '../lib/options'
import { roleOf } from '../lib/roles'
import type { Guest, OriginalsSession, Reel } from '../lib/types'
import { useAmbassadorForms } from './useAmbassadorForms'

const role = roleOf('orig')

export function Originals() {
  const { db, loading, lastLoaded, create, update, remove } = useData()
  const { canEdit, isAmbassador } = useAuth()
  const { period } = usePeriod()
  const toast = useToast()
  const [spec, setSpec] = useState<FormSpec | null>(null)
  const forms = useAmbassadorForms()

  if (loading && !lastLoaded) return <Spinner />
  if (isAmbassador) return <MemberOriginals />

  const m = originalsMetrics(db, period)
  const rm = reelMetrics(db, period)
  const today = todayIso()
  const upcoming = db.originals_sessions
    .filter((s) => (s.status === 'planning' || s.status === 'scheduled') && s.session_date >= today)
    .sort((a, b) => (a.session_date < b.session_date ? -1 : 1))
  const upcomingIds = new Set(upcoming.map((s) => s.id))
  const listed = db.originals_sessions
    .filter((s) => inRange(s.session_date, period) && !upcomingIds.has(s.id))
    .sort((a, b) => (a.session_date < b.session_date ? 1 : -1))

  const openSession = (s?: OriginalsSession) =>
    setSpec({
      title: s ? 'Edit session' : 'Plan a session',
      subtitle: 'MedFlicks keeps final editorial and medical/scientific approval.',
      fields: SESSION_FIELDS,
      initial: s ?? { session_date: m.nextDue && m.nextDue >= today ? m.nextDue : addDaysIso(today, 7), status: 'planning', approval: 'not_submitted' },
      submitLabel: s ? 'Save changes' : 'Add session',
      onSubmit: async (d) => {
        if (s) await update('originals_sessions', s.id, d as Partial<OriginalsSession>)
        else await create('originals_sessions', d as Partial<OriginalsSession>)
        toast(s ? 'Session updated' : 'Session added')
      },
      onDelete: s
        ? async () => {
            await remove('originals_sessions', s.id)
            toast('Session deleted')
          }
        : undefined,
    })

  const openGuest = (sessionId: string, g?: Guest) =>
    setSpec({
      title: g ? `Edit ${g.name}` : 'Add guest',
      fields: GUEST_FIELDS,
      initial: g ?? { status: 'identified' },
      submitLabel: g ? 'Save changes' : 'Add guest',
      onSubmit: async (d) => {
        if (g) await update('originals_guests', g.id, d as Partial<Guest>)
        else await create('originals_guests', { ...(d as Partial<Guest>), session_id: sessionId })
        toast(g ? 'Guest updated' : 'Guest added')
      },
      onDelete: g
        ? async () => {
            await remove('originals_guests', g.id)
            toast('Guest removed')
          }
        : undefined,
    })

  return (
    <>
      <PageHeader
        role={role}
        title={role.name}
        subtitle="Students join on Google Meet, the session is recorded, and MedFlicks cuts reels from it for Instagram."
        right={
          <>
            <PeriodPicker />
            <Link to="/discussion" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-raised px-3.5 text-sm font-medium text-fg hover:bg-hover">
              <MessagesSquare className="size-4" /> Discussion
            </Link>
            {canEdit && (
              <Button variant="primary" icon={CalendarPlus} onClick={() => openSession()}>
                Plan session
              </Button>
            )}
          </>
        }
      />

      <Cadence />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Sessions held" value={m.held} hint={period.label} />
        <Stat label="Guests coordinated" value={m.guests} hint="confirmed or appeared" />
        <Stat label="Views" value={m.views == null ? '—' : num(m.views)} hint="on sessions held" />
        <Stat label="Reels cut" value={num(rm.fromSessions)} hint={rm.sessionViews ? `${num(rm.sessionViews)} views` : 'from sessions'} />
        <Stat label="New leads" value={m.leads} hint="ambassador / contributor" />
      </div>

      {upcoming.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 text-sm font-semibold text-fg">Upcoming</h2>
          <div className="space-y-3">
            {upcoming.map((s) => (
              <SessionCard key={s.id} s={s} onEdit={openSession} onGuest={openGuest} onReel={(sid, r) => forms.openReel(r, { sessionId: sid })} defaultOpen />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-fg">{period.mode === 'all' ? 'All sessions' : `Sessions in ${period.label}`}</h2>
        {listed.length ? (
          <div className="space-y-3">
            {listed.map((s) => (
              <SessionCard key={s.id} s={s} onEdit={openSession} onGuest={openGuest} onReel={(sid, r) => forms.openReel(r, { sessionId: sid })} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={Clapperboard}
              title={period.mode === 'all' ? 'No sessions yet' : 'No sessions in this period'}
              text="One MedFlicks Originals session every two weeks — plan the next one with topic, clips and guests."
              action={canEdit && <Button variant="primary" icon={CalendarPlus} onClick={() => openSession()}>Plan session</Button>}
            />
          </Card>
        )}
      </section>

      <FormModal spec={spec} onClose={() => setSpec(null)} />
      {forms.modal}
    </>
  )
}

/** What ambassadors & influencers see: upcoming sessions with the Meet link, and past sessions with their reels. */
function MemberOriginals() {
  const { db } = useData()
  const today = todayIso()
  const upcoming = db.originals_sessions
    .filter((s) => (s.status === 'planning' || s.status === 'scheduled') && s.session_date >= today)
    .sort((a, b) => (a.session_date < b.session_date ? -1 : 1))
  const past = db.originals_sessions
    .filter((s) => s.status === 'held' || s.status === 'published')
    .sort((a, b) => (a.session_date < b.session_date ? 1 : -1))

  return (
    <>
      <PageHeader
        role={role}
        title="MedFlicks Originals"
        subtitle="Join live sessions on Google Meet. Every session is recorded and cut into reels for the MedFlicks Instagram."
        right={
          <Link to="/discussion" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hi">
            <MessagesSquare className="size-4" /> Share ideas in Discussion
          </Link>
        }
      />
      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold text-fg">Upcoming</h2>
        {upcoming.length ? (
          <div className="space-y-3">
            {upcoming.map((s) => (
              <SessionCard key={s.id} s={s} defaultOpen />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState icon={Clapperboard} title="Nothing scheduled yet" text="The next session and its Google Meet link will appear here." />
          </Card>
        )}
      </section>
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-fg">Past sessions</h2>
          <div className="space-y-3">
            {past.map((s) => (
              <SessionCard key={s.id} s={s} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
function Cadence() {
  const { db } = useData()
  const m = originalsMetrics(db, { start: null, end: null })
  const today = todayIso()
  const held = db.originals_sessions.filter((s) => s.status === 'held' || s.status === 'published')
  // last 8 fortnights ending today
  const slots = Array.from({ length: 8 }, (_, i) => {
    const end = addDaysIso(today, -14 * (7 - i))
    const start = addDaysIso(end, -13)
    const hit = held.some((s) => s.session_date >= start && s.session_date <= end)
    return { start, end, hit }
  })
  const first = held.map((s) => s.session_date).sort()[0]
  const counted = slots.filter((s) => first && s.end >= first)
  const hits = counted.filter((s) => s.hit).length
  const overdue = !m.nextScheduled && m.nextDue && m.nextDue < today

  return (
    <Card className="mb-6">
      <CardHeader title="Fortnightly cadence" subtitle="One session every two weeks — each block is a 14-day window, the newest on the right" />
      <div className="grid gap-5 px-5 py-4 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex gap-1.5">
          {slots.map((s) => (
            <div key={s.start} className="min-w-0 flex-1" title={`${fmtDate(s.start)} – ${fmtDate(s.end)}: ${s.hit ? 'session held' : 'no session'}`}>
              <div className={cx('grid h-9 place-items-center rounded-md', s.hit ? 'bg-role-orig text-white' : 'bg-raised text-faint ring-1 ring-line-strong ring-inset')}>
                {s.hit ? <Check className="size-4" /> : <X className="size-3.5" />}
              </div>
              <div className="mt-1 truncate text-center text-[10px] text-faint">{format(parseISO(s.end), 'd MMM')}</div>
            </div>
          ))}
        </div>
        <div className="flex gap-6 text-sm">
          <div>
            <div className="text-xs text-muted">On schedule</div>
            <div className="text-lg font-semibold text-fg">{counted.length ? `${hits} / ${counted.length}` : '—'}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Last session</div>
            <div className="text-sm font-medium text-fg">{m.lastHeld ? fmtDate(m.lastHeld.session_date) : '—'}</div>
            <div className="text-xs text-faint">{m.lastHeld ? relDays(m.lastHeld.session_date) : 'none yet'}</div>
          </div>
          <div>
            <div className="text-xs text-muted">{m.nextScheduled ? 'Next scheduled' : 'Next due by'}</div>
            <div className={cx('text-sm font-medium', overdue ? 'text-bad-text' : 'text-fg')}>
              {m.nextScheduled ? fmtDate(m.nextScheduled.session_date) : m.nextDue ? fmtDate(m.nextDue) : '—'}
            </div>
            <div className={cx('text-xs', overdue ? 'text-bad-text' : 'text-faint')}>
              {overdue ? 'Overdue' : m.nextScheduled ? relDays(m.nextScheduled.session_date) : m.nextDue ? relDays(m.nextDue) : ''}
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}

function SessionCard({
  s,
  onEdit,
  onGuest,
  onReel,
  defaultOpen,
}: {
  s: OriginalsSession
  onEdit?: (s: OriginalsSession) => void
  onGuest?: (sessionId: string, g?: Guest) => void
  onReel?: (sessionId: string, r?: Reel) => void
  defaultOpen?: boolean
}) {
  const { db } = useData()
  const { canEdit: admin, isStaff } = useAuth()
  const canEdit = admin && !!onEdit
  const reels = db.reels.filter((r) => r.session_id === s.id).sort((a, b) => (a.posted_on < b.posted_on ? 1 : -1))
  const meet = safeUrl(s.meet_link)
  const upcoming = (s.status === 'planning' || s.status === 'scheduled') && s.session_date >= todayIso()
  const [open, setOpen] = useState(!!defaultOpen)
  const guests = db.originals_guests.filter((g) => g.session_id === s.id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
  const confirmed = guests.filter((g) => g.status === 'confirmed' || g.status === 'appeared').length
  const date = parseISO(s.session_date)
  const rec = safeUrl(s.recording_link)
  const pub = safeUrl(s.published_link)

  return (
    <Card className="overflow-hidden">
      <div className="flex items-stretch">
        <button onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 p-4 text-left hover:bg-tint/[0.03]" aria-expanded={open}>
          <div className="w-14 shrink-0 rounded-xl border border-line-strong bg-raised py-1.5 text-center">
            <div className="text-[10px] font-semibold tracking-wider text-role-orig uppercase">{format(date, 'MMM')}</div>
            <div className="text-xl leading-tight font-semibold text-fg">{format(date, 'd')}</div>
            <div className="text-[10px] text-faint">{format(date, 'EEE')}</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-fg">{s.title}</span>
              <Badge tone={optTone(SESSION_STATUS, s.status)}>{optLabel(SESSION_STATUS, s.status)}</Badge>
              {isStaff && <Badge tone={optTone(APPROVAL, s.approval)}>{optLabel(APPROVAL, s.approval)}</Badge>}
            </div>
            <div className="mt-0.5 text-sm text-muted">{[s.subject, s.topic, s.format].filter(Boolean).join(' · ') || '—'}</div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
              {isStaff && (
                <span>
                  Guests: <span className="text-fg">{confirmed}</span> confirmed of {guests.length}
                </span>
              )}
              {reels.length > 0 && (
                <span>
                  Reels: <span className="text-fg">{reels.length}</span>
                </span>
              )}
              {s.views != null && (
                <span>
                  Views: <span className="text-fg">{num(s.views)}</span>
                </span>
              )}
              {s.ambassadors_engaged != null && (
                <span>
                  Ambassadors engaged: <span className="text-fg">{s.ambassadors_engaged}</span>
                </span>
              )}
              {s.new_leads != null && (
                <span>
                  New leads: <span className="text-fg">{s.new_leads}</span>
                </span>
              )}
            </div>
          </div>
          <ChevronDown className={cx('mt-1 size-4 shrink-0 text-faint transition-transform', open && 'rotate-180')} />
        </button>
        {upcoming && meet && (
          <div className="flex items-center border-l border-line px-3">
            <a href={meet} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-role-orig px-3 text-sm font-medium whitespace-nowrap text-white hover:opacity-90">
              <Video className="size-4" /> <span className="hidden sm:inline">Join Meet</span>
            </a>
          </div>
        )}
        {canEdit && (
          <div className="border-l border-line p-2">
            <button onClick={() => onEdit?.(s)} className="cursor-pointer rounded-md p-2 text-faint hover:bg-raised hover:text-fg" aria-label="Edit session">
              <Pencil className="size-4" />
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className="grid gap-5 border-t border-line bg-canvas/40 p-4 md:grid-cols-2">
          <div className="space-y-3 text-sm">
            <div>
              <div className="mb-1 text-xs font-medium text-muted">Topic & clip selection</div>
              <p className="whitespace-pre-line text-fg">{s.clips || <span className="text-faint">Not added yet</span>}</p>
            </div>
            {s.notes && (
              <div>
                <div className="mb-1 text-xs font-medium text-muted">Notes</div>
                <p className="whitespace-pre-line text-muted">{s.notes}</p>
              </div>
            )}
            {meet && !upcoming && isStaff && (
              <a href={meet} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-info hover:underline">
                <Video className="size-3" /> Meet link
              </a>
            )}
            {(rec || pub) && (
              <div className="flex flex-wrap gap-3 text-xs">
                {rec && (
                  <a href={rec} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-info hover:underline">
                    <ExternalLink className="size-3" /> Recording
                  </a>
                )}
                {pub && (
                  <a href={pub} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-info hover:underline">
                    <ExternalLink className="size-3" /> Published
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="space-y-4">
          {isStaff && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-medium text-muted">Guests</div>
              {canEdit && (
                <Button size="sm" icon={UserPlus} onClick={() => onGuest?.(s.id)}>
                  Add guest
                </Button>
              )}
            </div>
            {guests.length ? (
              <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
                {guests.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm text-fg">{g.name}</span>
                        <Badge tone={optTone(GUEST_STATUS, g.status)}>{optLabel(GUEST_STATUS, g.status)}</Badge>
                      </div>
                      <div className="truncate text-xs text-muted">{[g.designation, g.college].filter(Boolean).join(' · ') || '—'}</div>
                    </div>
                    <WhatsAppButton name={g.name} phone={g.phone} compact />
                    {canEdit && (
                      <button onClick={() => onGuest?.(s.id, g)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label={`Edit ${g.name}`}>
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line-strong px-3 py-4 text-center text-xs text-faint">No guests yet</p>
            )}
          </div>
          )}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-medium text-muted">Reels from this session</div>
              {canEdit && onReel && (
                <Button size="sm" icon={Plus} onClick={() => onReel(s.id)}>
                  Add reel
                </Button>
              )}
            </div>
            {reels.length ? (
              <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
                {reels.map((r) => {
                  const url = safeUrl(r.url)
                  return (
                    <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                      <Film className="size-3.5 shrink-0 text-brand-hi" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-fg">{r.title}</div>
                        <div className="text-xs text-faint">
                          {fmtDate(r.posted_on)}
                          {r.views != null && ` · ${num(r.views)} views`}
                        </div>
                      </div>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Open reel">
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                      {canEdit && onReel && (
                        <button onClick={() => onReel(s.id, r)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit reel">
                          <Pencil className="size-3.5" />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line-strong px-3 py-4 text-center text-xs text-faint">{upcoming ? 'Reels appear here after the session' : 'No reels added yet'}</p>
            )}
          </div>
          </div>
        </div>
      )}
    </Card>
  )
}
