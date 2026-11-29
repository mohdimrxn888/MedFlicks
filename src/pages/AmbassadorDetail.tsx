import { ArrowLeft, CalendarCheck, ExternalLink, Film, IndianRupee, MessageSquareText, Pencil, Plus, Workflow } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { ContactLinks } from '../components/Contact'
import { CountryLabel } from '../components/Flag'
import { Badge, Button, Card, CardHeader, EmptyState, Field, Spinner, Stars, Stat, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import { dayOf, daysSince, fmtDate, relDays, todayIso } from '../lib/dates'
import { friendlyError } from '../lib/backend'
import { initials, inr, instaLink, num, safeUrl } from '../lib/format'
import { perAmbassador, perMemberReels } from '../lib/metrics'
import { ACTIVITY_KIND, AMBASSADOR_STATUS, ENGAGEMENT, FEEDBACK_CATEGORY, FEEDBACK_SOURCE, isInfluencer, MEMBER_KIND, optLabel, optTone } from '../lib/options'
import { useAmbassadorForms } from './useAmbassadorForms'

export function AmbassadorDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db, loading, lastLoaded, update } = useData()
  const { canEdit } = useAuth()
  const toast = useToast()
  const forms = useAmbassadorForms()

  if (loading && !lastLoaded) return <Spinner />
  const a = db.ambassadors.find((x) => x.id === id)
  if (!a)
    return (
      <Card>
        <EmptyState
          icon={Workflow}
          title="Not found"
          text="They may have been deleted."
          action={
            <Link to="/ambassadors" className="text-sm text-brand-hi hover:underline">
              Back to the roster
            </Link>
          }
        />
      </Card>
    )

  const stats = perAmbassador(db)(a.id)
  const works = db.ambassador_activities.filter((x) => x.ambassador_id === a.id).sort((x, y) => (x.activity_date < y.activity_date ? 1 : -1))
  const sales = db.ambassador_sales.filter((x) => x.ambassador_id === a.id).sort((x, y) => (x.sale_date < y.sale_date ? 1 : -1))
  const feedback = db.feedback.filter((x) => x.ambassador_id === a.id).sort((x, y) => (x.received_on < y.received_on ? 1 : -1))
  const reels = db.reels.filter((x) => x.member_id === a.id).sort((x, y) => (x.posted_on < y.posted_on ? 1 : -1))
  const reelStats = perMemberReels(db)(a.id)
  const showReels = isInfluencer(a.kind) || reels.length > 0
  const since = daysSince(a.last_contacted_on)
  const stale = (a.status === 'active' || a.status === 'onboarding') && (since == null || since >= 14)
  const ig = instaLink(a.instagram)

  const markContacted = async () => {
    try {
      await update('ambassadors', a.id, { last_contacted_on: todayIso() })
      toast(`Marked ${a.full_name} as contacted today`)
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  return (
    <>
      <Link to="/ambassadors" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Back to the roster
      </Link>

      <Card className="mb-5">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-role-amb/15 text-lg font-semibold text-role-amb">{initials(a.full_name)}</div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-fg">{a.full_name}</h1>
                <Badge tone={optTone(MEMBER_KIND, a.kind)}>{optLabel(MEMBER_KIND, a.kind)}</Badge>
                <Badge tone={optTone(AMBASSADOR_STATUS, a.status)}>{optLabel(AMBASSADOR_STATUS, a.status)}</Badge>
                {a.user_id && <Badge tone="info">Has an account</Badge>}
              </div>
              <div className="mt-1 text-sm text-fg">{a.college_name}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                <CountryLabel code={a.country} className="text-fg" />
                <span>{[a.course, a.year_of_study, [a.college_city, a.college_state].filter(Boolean).join(', '), a.university].filter(Boolean).join(' · ')}</span>
              </div>
              <div className="mt-3">
                <ContactLinks name={a.full_name} phone={a.phone} email={a.email} instagram={a.instagram} />
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button icon={CalendarCheck} onClick={markContacted}>
                Contacted today
              </Button>
              <Button icon={Pencil} onClick={() => forms.openAmbassador(a, () => navigate('/ambassadors'))}>
                Edit
              </Button>
            </div>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line px-5 py-4 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Phone">{a.phone || '—'}</Field>
          <Field label="Referral code">{a.referral_code ? <span className="font-mono">{a.referral_code}</span> : '—'}</Field>
          <Field label="Joined on">{fmtDate(a.joined_on)}</Field>
          <Field label="Last contacted">
            <span className={cx(stale && 'text-warn')}>{a.last_contacted_on ? `${fmtDate(a.last_contacted_on)} (${relDays(a.last_contacted_on)})` : 'Never'}</span>
          </Field>
          <Field label="Engagement">{a.engagement ? <Badge tone={optTone(ENGAGEMENT, a.engagement)}>{optLabel(ENGAGEMENT, a.engagement)}</Badge> : '—'}</Field>
          <Field label="Quality">
            <Stars value={a.quality_rating} />
          </Field>
          <Field label="Email">{a.email || '—'}</Field>
          <Field label="Instagram">
            {ig ? (
              <a href={ig} target="_blank" rel="noopener noreferrer" className="text-info hover:underline">
                {a.instagram}
              </a>
            ) : (
              '—'
            )}
          </Field>
          <Field label="Added to tracker">{fmtDate(dayOf(a.created_at))}</Field>
        </dl>
        {a.notes && <p className="border-t border-line px-5 py-4 text-sm whitespace-pre-line text-muted">{a.notes}</p>}
      </Card>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Works done" value={num(stats.works)} hint={stats.lastWork ? `last ${relDays(stats.lastWork)}` : 'none yet'} />
        {showReels ? <Stat label="Reels" value={num(reelStats.reels)} hint={reelStats.views ? `${num(reelStats.views)} views` : 'no views logged'} /> : <Stat label="Students reached" value={num(stats.reach)} />}
        <Stat label="Sales" value={num(stats.sales)} hint={`${stats.units} units`} />
        <Stat label="Revenue attributed" value={inr(stats.revenue)} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Works done so far"
            subtitle={`${works.length} logged`}
            right={canEdit && <Button size="sm" icon={Plus} onClick={() => forms.openActivity(undefined, a.id)}>Log work</Button>}
          />
          {works.length ? (
            <ol className="relative px-5 py-4">
              <span className="absolute top-6 bottom-6 left-[27px] w-px bg-line" aria-hidden />
              {works.map((w) => {
                const link = safeUrl(w.link)
                return (
                  <li key={w.id} className="relative flex gap-4 pb-5 last:pb-0">
                    <span className="relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full bg-role-amb ring-4 ring-panel" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-faint tabular">{fmtDate(w.activity_date)}</span>
                        <Badge tone={optTone(ACTIVITY_KIND, w.kind)}>{optLabel(ACTIVITY_KIND, w.kind)}</Badge>
                        {w.students_reached != null && <span className="text-xs text-muted">{num(w.students_reached)} reached</span>}
                      </div>
                      <div className="mt-1 text-sm text-fg">{w.title}</div>
                      {w.details && <div className="mt-0.5 text-xs whitespace-pre-line text-muted">{w.details}</div>}
                      {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-info hover:underline">
                          <ExternalLink className="size-3" /> Proof
                        </a>
                      )}
                    </div>
                    {canEdit && (
                      <button onClick={() => forms.openActivity(w)} className="h-fit cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit">
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <EmptyState icon={Workflow} title="No works logged yet" text="Log outreach, onboarding calls, promotions and campaigns here." />
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Sales"
              subtitle={`${sales.length} sales · ${inr(stats.revenue)}`}
              right={canEdit && <Button size="sm" icon={Plus} onClick={() => forms.openSale(undefined, a.id)}>Record sale</Button>}
            />
            {sales.length ? (
              <ul className="divide-y divide-line">
                {sales.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-fg">
                        {s.quantity} × {s.product || 'Sale'}
                      </div>
                      <div className="text-xs text-faint">
                        {fmtDate(s.sale_date)}
                        {s.referral_code && ` · ${s.referral_code}`}
                      </div>
                    </div>
                    <span className="text-sm text-fg tabular">{inr(s.amount)}</span>
                    {canEdit && (
                      <button onClick={() => forms.openSale(s)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit">
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={IndianRupee} title="No sales yet" />
            )}
          </Card>

          {showReels && (
            <Card>
              <CardHeader
                title="Reels"
                subtitle={`${reels.length} posted${reelStats.last ? ` · last ${relDays(reelStats.last)}` : ''}`}
                right={canEdit && <Button size="sm" icon={Plus} onClick={() => forms.openReel(undefined, { memberId: a.id })}>Add reel</Button>}
              />
              {reels.length ? (
                <ul className="divide-y divide-line">
                  {reels.map((r) => {
                    const url = safeUrl(r.url)
                    return (
                      <li key={r.id} className="flex items-center gap-3 px-5 py-3">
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
                        {canEdit && (
                          <button onClick={() => forms.openReel(r)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit reel">
                            <Pencil className="size-3.5" />
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState icon={Film} title="No reels yet" />
              )}
            </Card>
          )}

          <Card>
            <CardHeader
              title="Feedback via this person"
              right={canEdit && <Button size="sm" icon={Plus} onClick={() => forms.openFeedback(undefined, a.id)}>Add</Button>}
            />
            {feedback.length ? (
              <ul className="divide-y divide-line">
                {feedback.map((f) => (
                  <li key={f.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge>{optLabel(FEEDBACK_CATEGORY, f.category)}</Badge>
                        <Badge tone="info">{optLabel(FEEDBACK_SOURCE, f.source)}</Badge>
                      </div>
                      {canEdit && (
                        <button onClick={() => forms.openFeedback(f)} className="cursor-pointer rounded-md p-1 text-faint hover:bg-raised hover:text-fg" aria-label="Edit">
                          <Pencil className="size-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-fg">{f.summary}</p>
                    <div className="mt-1 text-xs text-faint">{fmtDate(f.received_on)}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={MessageSquareText} title="No feedback yet" />
            )}
          </Card>
        </div>
      </div>

      {forms.modal}
    </>
  )
}
