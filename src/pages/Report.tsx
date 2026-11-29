import { Logo } from '../components/Logo'
import { Copy, Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { PeriodPicker } from '../components/PeriodPicker'
import { Button, PageHeader, RoleDot, Spinner } from '../components/ui'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { useToast } from '../context/toast'
import { dayOf, fmtDate, inRange, relDays } from '../lib/dates'
import { inr, num, plural } from '../lib/format'
import { countryName } from '../lib/countries'
import { ambassadorMetrics, growthMetrics, joinedByCountry, nameMap, originalsMetrics, perMemberReels, reelMetrics } from '../lib/metrics'
import {
  ACTIVITY_KIND,
  AMBASSADOR_STATUS,
  APPROVAL,
  FEEDBACK_CATEGORY,
  FEEDBACK_SOURCE,
  GROWTH_CATEGORY,
  GROWTH_STATUS,
  MEMBER_KIND,
  optLabel,
  SESSION_STATUS,
  UPDATE_KIND,
} from '../lib/options'
import { roleOf } from '../lib/roles'
import type { Period } from '../lib/dates'
import type { Db } from '../lib/types'

export function Report() {
  const { db, loading, lastLoaded } = useData()
  const { period } = usePeriod()
  const toast = useToast()
  if (loading && !lastLoaded) return <Spinner />

  const owner = db.profiles.filter((p) => p.role === 'admin').sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0]
  const names = nameMap(db.ambassadors)
  const am = ambassadorMetrics(db, period)
  const gm = growthMetrics(db, period)
  const om = originalsMetrics(db, period)
  const rm = reelMetrics(db, period)
  const countries = joinedByCountry(db, period)
  const reelsBy = perMemberReels(db, period)
  const creators = db.ambassadors.filter((a) => reelsBy(a.id).reels > 0).sort((a, b) => reelsBy(b.id).reels - reelsBy(a.id).reels)

  const byDate = <T,>(key: keyof T) => (a: T, b: T) => (String(a[key]) < String(b[key]) ? -1 : 1)
  const added = db.ambassadors.filter((a) => inRange(dayOf(a.created_at), period)).sort(byDate('created_at'))
  const works = db.ambassador_activities.filter((x) => inRange(x.activity_date, period)).sort(byDate('activity_date'))
  const sales = db.ambassador_sales.filter((x) => inRange(x.sale_date, period)).sort(byDate('sale_date'))
  const updates = db.ambassador_updates.filter((x) => inRange(x.sent_on, period)).sort(byDate('sent_on'))
  const feedback = db.feedback.filter((x) => inRange(x.received_on, period)).sort(byDate('received_on'))
  const growth = db.growth_contributions.filter((x) => inRange(x.contributed_on, period)).sort(byDate('contributed_on'))
  const sessions = db.originals_sessions.filter((x) => inRange(x.session_date, period)).sort(byDate('session_date'))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText(db, period, owner?.full_name))
      toast('Summary copied — paste it into WhatsApp, email or Slack')
    } catch {
      toast('Couldn’t copy — your browser blocked clipboard access', 'error')
    }
  }

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title="Work report"
          subtitle="A printable summary of everything done in the selected week or month."
          right={
            <>
              <PeriodPicker />
              <Button icon={Copy} onClick={copy}>
                Copy summary
              </Button>
              <Button variant="primary" icon={Printer} onClick={() => window.print()}>
                Print / PDF
              </Button>
            </>
          }
        />
      </div>

      <article className="report rounded-2xl border border-line bg-panel p-6 sm:p-10">
        <header className="border-b border-line pb-6">
          <div className="flex items-center gap-3">
            <Logo alt="" className="h-8 w-auto" />
            <div className="text-xs font-medium tracking-widest text-muted uppercase">MedFlicks · Business development report</div>
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-fg">{period.mode === 'all' ? 'All work to date' : period.label}</h1>
          <p className="mt-1 text-sm text-muted">
            {owner?.full_name ? `${owner.full_name}${owner.title ? `, ${owner.title}` : ''} · ` : ''}Generated {fmtDate(new Date().toISOString().slice(0, 10))}
          </p>
        </header>

        <section className="print-break grid gap-4 border-b border-line py-6 sm:grid-cols-3">
          <Summary role="amb" lines={[`${plural(am.added, 'person', 'people')} onboarded${countries.length ? ` from ${plural(countries.length, 'country', 'countries')}` : ''}`, `${plural(rm.byMembers, 'reel')} by influencers · ${num(rm.memberViews)} views`, `${plural(am.works, 'work')} logged · ${num(am.reach)} students reached`, `${plural(am.salesCount, 'sale')} · ${inr(am.revenue)}`, `${plural(am.updates, 'update')} sent · ${am.feedback} feedback collected`]} />
          <Summary role="growth" lines={[plural(gm.total, 'contribution'), `${gm.accepted} accepted or implemented`, plural(gm.creatorFeedback, 'creator feedback review'), gm.acceptanceRate == null ? 'No decisions yet' : `${gm.acceptanceRate}% acceptance rate`]} />
          <Summary role="orig" lines={[`${plural(om.held, 'session')} held · ${om.planned} planned`, `${plural(om.guests, 'guest')} · ${plural(rm.fromSessions, 'reel')} cut`, `${om.views == null ? 'No views recorded' : `${num(om.views)} views`} · ${om.leads} new leads`, om.nextScheduled ? `Next: ${fmtDate(om.nextScheduled.session_date)}` : om.nextDue ? `Next due by ${fmtDate(om.nextDue)}` : '—']} />
        </section>

        <RoleSection role="amb">
          <Block title="Ambassadors & influencers onboarded" count={added.length} extra={countries.length ? countries.map(([c, n]) => `${countryName(c)} ${n}`).join(' · ') : undefined}>
            <Table
              head={['Joined', 'Name', 'As', 'Country', 'College', 'Year', 'Status']}
              rows={added.map((a) => [fmtDate(dayOf(a.created_at)), a.full_name, optLabel(MEMBER_KIND, a.kind), countryName(a.country), [a.college_name, a.college_city].filter(Boolean).join(', '), a.year_of_study ?? '—', optLabel(AMBASSADOR_STATUS, a.status)])}
            />
          </Block>
          <Block title="Reels by influencers" count={rm.byMembers} extra={rm.byMembers ? `${num(rm.memberViews)} views` : undefined}>
            <Table head={['Influencer', 'Country', 'Reels', 'Views']} rows={creators.map((a) => [a.full_name, countryName(a.country), String(reelsBy(a.id).reels), num(reelsBy(a.id).views)])} />
          </Block>
          <Block title="Works done" count={works.length}>
            <Table head={['Date', 'Ambassador', 'Type', 'What was done', 'Reach']} rows={works.map((w) => [fmtDate(w.activity_date), names.get(w.ambassador_id) ?? '—', optLabel(ACTIVITY_KIND, w.kind), w.title, w.students_reached != null ? num(w.students_reached) : '—'])} />
          </Block>
          <Block title="Sales" count={sales.length} extra={sales.length ? `Total ${inr(am.revenue)}` : undefined}>
            <Table head={['Date', 'Ambassador', 'Product', 'Qty', 'Amount']} rows={sales.map((s) => [fmtDate(s.sale_date), names.get(s.ambassador_id) ?? '—', s.product ?? '—', String(s.quantity), inr(s.amount)])} />
          </Block>
          <Block title="Announcements sent" count={updates.length}>
            <Table head={['Date', 'Type', 'Title', 'Sent to']} rows={updates.map((u) => [fmtDate(u.sent_on), optLabel(UPDATE_KIND, u.kind), u.title, [u.audience, u.recipients != null ? `${u.recipients}` : null].filter(Boolean).join(' · ') || '—'])} />
          </Block>
          <Block title="Feedback collected" count={feedback.length}>
            <Table head={['Date', 'From', 'Category', 'Feedback', 'Shared']} rows={feedback.map((f) => [fmtDate(f.received_on), optLabel(FEEDBACK_SOURCE, f.source), optLabel(FEEDBACK_CATEGORY, f.category), f.summary, f.shared_with_team ? 'Yes' : 'No'])} />
          </Block>
        </RoleSection>

        <RoleSection role="growth">
          <Block title="Contributions" count={growth.length}>
            <Table head={['Date', 'Type', 'Idea / feedback', 'Status', 'Outcome']} rows={growth.map((g) => [fmtDate(g.contributed_on), optLabel(GROWTH_CATEGORY, g.category), g.title, optLabel(GROWTH_STATUS, g.status), g.outcome ?? '—'])} />
          </Block>
        </RoleSection>

        <RoleSection role="orig">
          <Block title="Sessions" count={sessions.length}>
            <Table
              head={['Date', 'Session', 'Status', 'Approval', 'Guests', 'Reels', 'Views']}
              rows={sessions.map((s) => {
                const guests = db.originals_guests.filter((g) => g.session_id === s.id)
                const reels = db.reels.filter((r) => r.session_id === s.id)
                return [
                  fmtDate(s.session_date),
                  [s.title, s.subject].filter(Boolean).join(' — '),
                  optLabel(SESSION_STATUS, s.status),
                  optLabel(APPROVAL, s.approval),
                  guests.length ? guests.map((g) => g.name).join(', ') : '—',
                  reels.length ? String(reels.length) : '—',
                  s.views != null ? num(s.views) : '—',
                ]
              })}
            />
          </Block>
        </RoleSection>
      </article>
    </>
  )
}

function Summary({ role: key, lines }: { role: 'amb' | 'growth' | 'orig'; lines: string[] }) {
  const r = roleOf(key)
  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-semibold text-fg">
        <RoleDot color={r.color} /> {r.name}
      </div>
      <ul className="mt-2 space-y-1 text-sm text-muted">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  )
}

function RoleSection({ role: key, children }: { role: 'amb' | 'growth' | 'orig'; children: ReactNode }) {
  const r = roleOf(key)
  return (
    <section className="border-b border-line py-6 last:border-b-0">
      <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-fg">
        <RoleDot color={r.color} className="size-2.5" /> {r.name}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

function Block({ title, count, extra, children }: { title: string; count: number; extra?: string; children: ReactNode }) {
  return (
    <div className="print-break">
      <h3 className="mb-2 flex items-baseline gap-2 text-sm font-medium text-fg">
        {title} <span className="text-xs font-normal text-faint">{count}</span>
        {extra && <span className="ml-auto text-xs font-medium text-muted">{extra}</span>}
      </h3>
      {count ? children : <p className="text-sm text-faint">None in this period.</p>}
    </div>
  )
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="scrollbar-thin -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[34rem] text-left text-[13px] sm:min-w-0 sm:text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-faint">
            {head.map((h) => (
              <th key={h} className="py-1.5 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/60 align-top last:border-b-0">
              {r.map((c, j) => (
                <td key={j} className={j === 0 ? 'py-1.5 pr-4 whitespace-nowrap text-muted tabular' : 'py-1.5 pr-4 text-fg'}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
/** Plain-text summary formatted for WhatsApp (*bold*) / email. */
function summaryText(db: Db, range: Period, ownerName?: string) {
  const label = range.label
  const mode = range.mode
  const am = ambassadorMetrics(db, range)
  const gm = growthMetrics(db, range)
  const om = originalsMetrics(db, range)
  const growth = db.growth_contributions.filter((g) => inRange(g.contributed_on, range))
  const sessions = db.originals_sessions.filter((s) => inRange(s.session_date, range) && (s.status === 'held' || s.status === 'published'))
  const L: string[] = []
  L.push('*MedFlicks — Business development report*')
  L.push(`${mode === 'week' ? 'Week' : mode === 'month' ? 'Month' : 'Period'}: ${label}${ownerName ? ` · ${ownerName}` : ''}`)
  L.push('')
  L.push('*College Ambassador Management*')
  const rm = reelMetrics(db, range)
  const countries = joinedByCountry(db, range)
  L.push(`• Ambassadors & influencers onboarded: ${am.added}${countries.length ? ` (${countries.map(([c, n]) => `${countryName(c)} ${n}`).join(', ')})` : ''} — ${am.active} active in total`)
  L.push(`• Reels by influencers: ${rm.byMembers} (${num(rm.memberViews)} views, ${rm.creators} creators)`)
  L.push(`• Works logged: ${am.works} (students reached: ${num(am.reach)})`)
  L.push(`• Sales: ${am.salesCount} (${am.units} units, ${inr(am.revenue)})`)
  L.push(`• Announcements sent: ${am.updates} · Feedback collected: ${am.feedback}`)
  L.push('')
  L.push('*Content & Growth Support*')
  L.push(`• Contributions: ${gm.total} (accepted/implemented: ${gm.accepted})`)
  for (const g of growth.slice(0, 12)) L.push(`  – ${optLabel(GROWTH_CATEGORY, g.category)}: ${g.title} [${optLabel(GROWTH_STATUS, g.status)}]`)
  if (growth.length > 12) L.push(`  – …and ${growth.length - 12} more`)
  L.push('')
  L.push('*MedFlicks Originals*')
  L.push(`• Sessions held: ${om.held} · Reels cut from sessions: ${rm.fromSessions}`)
  for (const s of sessions) {
    const guests = db.originals_guests.filter((g) => g.session_id === s.id && (g.status === 'confirmed' || g.status === 'appeared'))
    L.push(`  – ${fmtDate(s.session_date)}: ${s.title}${s.subject ? ` (${s.subject})` : ''}${guests.length ? ` — guests: ${guests.map((g) => g.name).join(', ')}` : ''}`)
  }
  if (om.nextScheduled) L.push(`• Next session: ${fmtDate(om.nextScheduled.session_date)} (${relDays(om.nextScheduled.session_date)}) — ${om.nextScheduled.title}`)
  else if (om.nextDue) L.push(`• Next session due by ${fmtDate(om.nextDue)}`)
  return L.join('\n')
}
