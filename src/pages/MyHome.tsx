import { format, parseISO } from 'date-fns'
import { Clapperboard, ExternalLink, Film, Megaphone, MessagesSquare, Pencil, Plus, Video, Workflow } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CountryLabel } from '../components/Flag'
import { Badge, Button, Card, CardHeader, EmptyState, Spinner, Stat, cx } from '../components/ui'
import { WelcomePopup, welcomeKey } from '../components/WelcomePopup'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { dayOf, daysSince, fmtDate, getPeriod, inRange, relDays, todayIso } from '../lib/dates'
import { firstName, num, safeUrl } from '../lib/format'
import { ACTIVITY_KIND, isCampusAmbassador, isInfluencer, MEMBER_KIND, optLabel, optTone, UPDATE_KIND } from '../lib/options'
import { useAmbassadorForms } from './useAmbassadorForms'

/** Home for a campus ambassador / influencer account. */
export function MyHome() {
  const { user, profile } = useAuth()
  const { db, loading, lastLoaded } = useData()
  const forms = useAmbassadorForms()
  const me = db.ambassadors.find((a) => a.user_id === user?.id)
  const [welcome, setWelcome] = useState(false)

  // Celebrate once, right after someone joins.
  useEffect(() => {
    if (!me || !user) return
    const fresh = (daysSince(me.joined_on ?? dayOf(me.created_at)) ?? 99) <= 7
    if (fresh && !localStorage.getItem(welcomeKey(user.id))) setWelcome(true)
  }, [me, user])
  const closeWelcome = useCallback(() => {
    if (user) localStorage.setItem(welcomeKey(user.id), '1')
    setWelcome(false)
  }, [user])

  if (loading && !lastLoaded) return <Spinner />

  if (!me)
    return (
      <Card className="mx-auto max-w-lg">
        <EmptyState
          icon={Pencil}
          title={`Hi ${firstName(profile?.full_name || 'there')}! Let’s set up your profile`}
          text="Add your country, college, year and WhatsApp so the MedFlicks team can reach you."
          action={
            <Button variant="primary" onClick={() => forms.openMyDetails(undefined)}>
              Complete my details
            </Button>
          }
        />
        {forms.modal}
      </Card>
    )

  const amb = isCampusAmbassador(me.kind)
  const inf = isInfluencer(me.kind)
  const month = getPeriod('month', new Date())
  const works = db.ambassador_activities.filter((w) => w.ambassador_id === me.id)
  const reels = db.reels.filter((r) => r.member_id === me.id)
  const sales = db.ambassador_sales.filter((s) => s.ambassador_id === me.id)
  const monthWorks = works.filter((w) => inRange(w.activity_date, month))
  const monthReels = reels.filter((r) => inRange(r.posted_on, month))
  const today = todayIso()
  const next = db.originals_sessions
    .filter((s) => (s.status === 'scheduled' || s.status === 'planning') && s.session_date >= today)
    .sort((a, b) => (a.session_date < b.session_date ? -1 : 1))[0]
  const news = [...db.ambassador_updates].sort((a, b) => (a.sent_on < b.sent_on ? 1 : -1)).slice(0, 5)

  const feed = [
    ...works.map((w) => ({ id: w.id, date: w.activity_date, kind: 'work' as const, w })),
    ...reels.map((r) => ({ id: r.id, date: r.posted_on, kind: 'reel' as const, r })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 12)

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Hi {firstName(me.full_name)} 👋</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
            <Badge tone={optTone(MEMBER_KIND, me.kind)}>{optLabel(MEMBER_KIND, me.kind)}</Badge>
            <CountryLabel code={me.country} />
            <span className="truncate">{[me.college_name, me.year_of_study].filter((x) => x && x !== '—').join(' · ')}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={Pencil} onClick={() => forms.openMyDetails(me)}>
            Edit my details
          </Button>
          {amb && (
            <Button variant={inf ? 'secondary' : 'primary'} icon={Plus} onClick={() => forms.openActivity(undefined, undefined, me)}>
              Log work
            </Button>
          )}
          {inf && (
            <Button variant="primary" icon={Plus} onClick={() => forms.openReel(undefined, { self: me })}>
              Add reel
            </Button>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {inf && <Stat label="Reels this month" value={num(monthReels.length)} hint={`${num(reels.length)} in total`} />}
        {inf && <Stat label="Reel views" value={num(reels.reduce((t, r) => t + (r.views ?? 0), 0))} hint="all reels you added" />}
        {amb && <Stat label="Work logged this month" value={num(monthWorks.length)} hint={`${num(works.length)} in total`} />}
        {amb && <Stat label="Students reached" value={num(works.reduce((t, w) => t + (w.students_reached ?? 0), 0))} hint="all time" />}
        {amb && !inf && <Stat label="Sales via you" value={num(sales.length)} hint="recorded by MedFlicks" />}
        {!amb && <Stat label="Originals reels" value={num(db.reels.filter((r) => !r.member_id).length)} hint="cut from sessions so far" />}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Next MedFlicks Originals" subtitle="Live on Google Meet — recorded and cut into reels" />
            {next ? <NextSession s={next} /> : <EmptyState icon={Clapperboard} title="No session scheduled yet" text="You’ll see the date and Meet link here as soon as it’s planned." />}
          </Card>

          <Card>
            <CardHeader title="From MedFlicks" subtitle="Offers, campaigns and instructions" />
            {news.length ? (
              <ul className="divide-y divide-line">
                {news.map((u) => (
                  <li key={u.id} className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={optTone(UPDATE_KIND, u.kind)}>{optLabel(UPDATE_KIND, u.kind)}</Badge>
                      <span className="text-xs text-faint">{fmtDate(u.sent_on)}</span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-fg">{u.title}</div>
                    {u.message && <p className="mt-0.5 text-sm whitespace-pre-line text-muted">{u.message}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Megaphone} title="No announcements yet" />
            )}
          </Card>

          <Link to="/discussion" className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-5 py-4 transition-colors hover:bg-raised">
            <MessagesSquare className="size-5 text-brand-hi" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-fg">Discussion</div>
              <div className="text-xs text-muted">Share myth videos, reaction videos and ideas with the team</div>
            </div>
            <span className="text-xs text-faint">Open →</span>
          </Link>
        </div>

        <Card className="h-fit">
          <CardHeader title="My activity" subtitle={inf && amb ? 'Your work and reels' : inf ? 'Your reels' : 'Your work'} />
          {feed.length ? (
            <ul className="divide-y divide-line">
              {feed.map((x) =>
                x.kind === 'reel' ? (
                  <li key={x.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand/12 text-brand-hi">
                      <Film className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-fg">{x.r.title}</div>
                      <div className="text-xs text-faint">
                        {fmtDate(x.r.posted_on)}
                        {x.r.views != null && ` · ${num(x.r.views)} views`}
                      </div>
                    </div>
                    {safeUrl(x.r.url) && (
                      <a href={safeUrl(x.r.url)!} target="_blank" rel="noopener noreferrer" className="rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Open reel">
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                    <button onClick={() => forms.openReel(x.r, { self: me })} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit reel">
                      <Pencil className="size-3.5" />
                    </button>
                  </li>
                ) : (
                  <li key={x.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-role-amb/12 text-role-amb">
                      <Workflow className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-fg">{x.w.title}</div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
                        {fmtDate(x.w.activity_date)}
                        <Badge tone={optTone(ACTIVITY_KIND, x.w.kind)}>{optLabel(ACTIVITY_KIND, x.w.kind)}</Badge>
                        {x.w.students_reached != null && `${num(x.w.students_reached)} reached`}
                      </div>
                    </div>
                    <button onClick={() => forms.openActivity(x.w, undefined, me)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit work">
                      <Pencil className="size-3.5" />
                    </button>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <EmptyState
              icon={inf ? Video : Workflow}
              title="Nothing here yet"
              text={inf ? 'Posted a reel? Add the link so it counts.' : 'Shared an offer or helped juniors? Log it so it counts.'}
              action={
                <Button variant="primary" icon={Plus} onClick={() => (inf ? forms.openReel(undefined, { self: me }) : forms.openActivity(undefined, undefined, me))}>
                  {inf ? 'Add my first reel' : 'Log my first work'}
                </Button>
              }
            />
          )}
        </Card>
      </div>

      {forms.modal}
      {welcome && <WelcomePopup kind={me.kind} name={me.full_name} college={me.college_name} onClose={closeWelcome} />}
    </>
  )
}

function NextSession({ s }: { s: { session_date: string; title: string; topic: string | null; meet_link: string | null } }) {
  const date = parseISO(s.session_date)
  const meet = safeUrl(s.meet_link)
  return (
    <div className="flex items-start gap-4 px-5 py-4">
      <div className="w-14 shrink-0 rounded-xl border border-line-strong bg-raised py-1.5 text-center">
        <div className="text-[10px] font-semibold tracking-wider text-role-orig uppercase">{format(date, 'MMM')}</div>
        <div className="text-xl leading-tight font-semibold text-fg">{format(date, 'd')}</div>
        <div className="text-[10px] text-faint">{format(date, 'EEE')}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-fg">{s.title}</div>
        {s.topic && <div className="text-sm text-muted">{s.topic}</div>}
        <div className="mt-0.5 text-xs text-faint">{relDays(s.session_date)}</div>
        <div className="mt-3">
          {meet ? (
            <a href={meet} target="_blank" rel="noopener noreferrer" className={cx('inline-flex h-9 items-center gap-2 rounded-lg bg-role-orig px-3.5 text-sm font-medium text-white hover:opacity-90')}>
              <Video className="size-4" /> Join Google Meet
            </a>
          ) : (
            <span className="text-xs text-faint">Meet link coming soon</span>
          )}
        </div>
      </div>
    </div>
  )
}
