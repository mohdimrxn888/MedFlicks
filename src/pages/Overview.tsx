import { ArrowRight, CalendarClock, Inbox, TriangleExclamationPoint, Trophy } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PeriodPicker } from '../components/PeriodPicker'
import { Card, CardHeader, EmptyState, PageHeader, RoleDot, Spinner, cx } from '../components/ui'
import { WorkChart } from '../components/WorkChart'
import { WorkList } from '../components/WorkList'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { daysSince, fmtDate, inRange, relDays, todayIso } from '../lib/dates'
import { inr, num, plural } from '../lib/format'
import { ambassadorMetrics, growthMetrics, originalsMetrics, perAmbassador, workItems } from '../lib/metrics'
import { JOB_ROLES, roleOf, type JobRole } from '../lib/roles'

export function Overview() {
  const { db, loading, lastLoaded } = useData()
  const { period, anchor } = usePeriod()
  const items = useMemo(() => workItems(db), [db])

  if (loading && !lastLoaded) return <Spinner />

  const prev = period.prev
  const prevLabel = period.mode === 'week' ? 'last week' : 'last month'
  const d = (cur: number, before: number | undefined) => (before == null ? null : cur - before)

  const am = ambassadorMetrics(db, period)
  const amP = prev ? ambassadorMetrics(db, prev) : null
  const gm = growthMetrics(db, period)
  const gmP = prev ? growthMetrics(db, prev) : null
  const om = originalsMetrics(db, period)
  const omP = prev ? originalsMetrics(db, prev) : null

  const inPeriod = items.filter((i) => inRange(i.date, period) && i.date <= todayIso())
  const total = inPeriod.length
  const prevTotal = prev ? items.filter((i) => inRange(i.date, prev)).length : null
  const byRole = JOB_ROLES.map((r) => ({ r, n: inPeriod.filter((i) => i.role === r.key).length }))

  const stats = perAmbassador(db, period)
  const top = db.ambassadors
    .map((a) => ({ a, s: stats(a.id) }))
    .filter((x) => x.s.works > 0 || x.s.sales > 0)
    .sort((x, y) => y.s.revenue - x.s.revenue || y.s.works - x.s.works)
    .slice(0, 5)

  const followUps = db.ambassadors
    .filter((a) => (a.status === 'active' || a.status === 'onboarding') && (daysSince(a.last_contacted_on) ?? 999) >= 14)
    .sort((a, b) => (a.last_contacted_on ?? '') < (b.last_contacted_on ?? '') ? -1 : 1)
  const awaitingReview = db.growth_contributions.filter((g) => g.status === 'submitted' || g.status === 'in_review').length
  const overdue = om.nextDue && !om.nextScheduled && om.nextDue < todayIso()

  const periodWord = period.mode === 'all' ? 'in total' : period.isCurrent ? `this ${period.mode}` : `in ${period.shortLabel}`

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle={period.mode === 'all' ? 'Everything logged so far, across all three roles.' : `Work across all three roles for ${period.label}.`}
        right={<PeriodPicker />}
      />

      {/* Hero */}
      <Card className="mb-5 overflow-hidden">
        <div className="relative grid gap-6 p-6 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_0%_0%,rgba(204,25,50,0.14),transparent_60%)]" />
          <div className="relative">
            <div className="text-sm text-muted">Work items logged {periodWord}</div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-6xl font-semibold tracking-tight text-fg">{num(total)}</span>
              {prevTotal != null && (
                <span className={cx('text-sm', total > prevTotal ? 'text-good-text' : total < prevTotal ? 'text-bad-text' : 'text-faint')}>
                  {total > prevTotal ? '▲' : total < prevTotal ? '▼' : '■'} {total - prevTotal > 0 ? '+' : ''}
                  {total - prevTotal} vs {prevLabel}
                </span>
              )}
            </div>
          </div>
          <div className="relative">
            <SegmentBar parts={byRole.map(({ r, n }) => ({ role: r, n }))} />
          </div>
        </div>
      </Card>

      {/* Role cards */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RoleCard
          role={roleOf('amb')}
          stats={[
            { label: 'People onboarded', value: num(am.added), delta: d(am.added, amP?.added) },
            { label: 'Works logged', value: num(am.works), delta: d(am.works, amP?.works), hint: `${num(am.reach)} students reached` },
            { label: 'Sales', value: inr(am.revenue), hint: `${am.salesCount} sales · ${am.units} units`, delta: d(am.salesCount, amP?.salesCount), deltaUnit: 'sales' },
            { label: 'Announcements & feedback', value: `${am.updates} · ${am.feedback}`, hint: 'announcements · feedback' },
          ]}
          footer={`${am.active} active · ${am.pipeline} in pipeline · ${am.influencers} influencers · ${am.total} people in total`}
        />
        <RoleCard
          role={roleOf('growth')}
          stats={[
            { label: 'Contributions', value: num(gm.total), delta: d(gm.total, gmP?.total) },
            { label: 'Accepted or implemented', value: num(gm.accepted), delta: d(gm.accepted, gmP?.accepted) },
            { label: 'Creator feedback given', value: num(gm.creatorFeedback), delta: d(gm.creatorFeedback, gmP?.creatorFeedback) },
            { label: 'Acceptance rate', value: gm.acceptanceRate == null ? '—' : `${gm.acceptanceRate}%`, hint: 'of ideas with a decision' },
          ]}
          footer={
            gm.total
              ? gm.byCategory
                  .filter((c) => c.count)
                  .map((c) => `${c.count} ${c.label.toLowerCase()}`)
                  .join(' · ')
              : 'No contributions logged in this period'
          }
        />
        <RoleCard
          role={roleOf('orig')}
          stats={[
            { label: 'Sessions held', value: num(om.held), delta: d(om.held, omP?.held) },
            { label: 'Guests coordinated', value: num(om.guests), hint: 'confirmed or appeared' },
            { label: 'Views', value: om.views == null ? '—' : num(om.views), hint: 'on sessions held this period' },
            { label: 'New leads', value: num(om.leads), hint: 'ambassador / contributor leads' },
          ]}
          footer={
            om.nextScheduled
              ? `Next session: ${fmtDate(om.nextScheduled.session_date)} (${relDays(om.nextScheduled.session_date)})`
              : om.nextDue
                ? `Next session due by ${fmtDate(om.nextDue)}`
                : 'No sessions logged yet'
          }
        />
      </div>

      {/* Chart */}
      <Card className="mb-5">
        <CardHeader
          title={`Work logged per ${period.mode === 'month' ? 'month' : 'week'}`}
          subtitle={period.mode === 'all' ? 'Last 12 weeks' : `Last ${period.mode === 'month' ? '12 months' : '12 weeks'} · the selected ${period.mode} is highlighted`}
        />
        <div className="px-5 py-4">
          <WorkChart items={items.filter((i) => i.date <= todayIso())} mode={period.mode === 'month' ? 'month' : 'week'} anchor={period.mode === 'all' ? new Date() : anchor} selected={period} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Recent work"
            subtitle={period.label}
            right={
              <Link to="/report" className="flex items-center gap-1 text-xs font-medium text-brand-hi hover:underline">
                Full report <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          {inPeriod.length ? (
            <WorkList items={inPeriod.slice(0, 12)} />
          ) : (
            <EmptyState icon={Inbox} title="Nothing logged in this period" text="Work added on the role pages shows up here." />
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Top ambassadors" subtitle={`By sales, then works · ${period.shortLabel}`} />
            {top.length ? (
              <ol className="divide-y divide-line">
                {top.map(({ a, s }, i) => (
                  <li key={a.id}>
                    <Link to={`/ambassadors/${a.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-tint/[0.03]">
                      <span className={cx('grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold', i === 0 ? 'bg-warn/15 text-warn' : 'bg-raised text-muted')}>
                        {i === 0 ? <Trophy className="size-3.5" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-fg">{a.full_name}</div>
                        <div className="truncate text-xs text-muted">{a.college_name}</div>
                      </div>
                      <div className="text-right text-xs tabular">
                        <div className="text-fg">{inr(s.revenue)}</div>
                        <div className="text-faint">{plural(s.works, 'work')}</div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState icon={Trophy} title="No ambassador activity yet" />
            )}
          </Card>

          <Card>
            <CardHeader title="Needs attention" />
            <ul className="divide-y divide-line text-sm">
              {overdue && (
                <Attention icon={CalendarClock} tone="bad" to="/originals">
                  Originals session overdue — the next one was due {fmtDate(om.nextDue)}
                </Attention>
              )}
              {followUps.slice(0, 4).map((a) => (
                <Attention key={a.id} icon={TriangleExclamationPoint} tone="warn" to={`/ambassadors/${a.id}`}>
                  Follow up with {a.full_name} — last contacted {relDays(a.last_contacted_on)}
                </Attention>
              ))}
              {followUps.length > 4 && (
                <Attention icon={TriangleExclamationPoint} tone="warn" to="/ambassadors">
                  {followUps.length - 4} more ambassadors not contacted in 14+ days
                </Attention>
              )}
              {awaitingReview > 0 && (
                <Attention icon={Inbox} tone="info" to="/growth">
                  {awaitingReview} content idea{awaitingReview === 1 ? '' : 's'} awaiting a decision
                </Attention>
              )}
              {!overdue && !followUps.length && !awaitingReview && <li className="px-5 py-4 text-muted">All caught up.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}

function SegmentBar({ parts }: { parts: Array<{ role: JobRole; n: number }> }) {
  const total = parts.reduce((t, p) => t + p.n, 0)
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-raised" role="img" aria-label={parts.map((p) => `${p.role.short}: ${p.n}`).join(', ')}>
        {total > 0 &&
          parts
            .filter((p) => p.n > 0)
            .map((p) => <div key={p.role.key} style={{ width: `${(p.n / total) * 100}%`, background: p.role.color }} title={`${p.role.short}: ${p.n}`} />)}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {parts.map((p) => (
          <Link key={p.role.key} to={p.role.path} className="group min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-muted group-hover:text-fg">
              <RoleDot color={p.role.color} />
              <span className="truncate">{p.role.short}</span>
            </div>
            <div className="mt-0.5 text-xl font-semibold text-fg">
              {p.n}
              <span className="ml-1.5 text-xs font-normal text-faint">{total ? Math.round((p.n / total) * 100) : 0}%</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

interface MiniStat {
  label: string
  value: ReactNode
  delta?: number | null
  deltaUnit?: string
  hint?: string
}

function RoleCard({ role, stats, footer }: { role: JobRole; stats: MiniStat[]; footer: string }) {
  const Icon = role.icon
  return (
    <Card className="flex flex-col">
      <Link to={role.path} className="group flex items-center gap-3 border-b border-line px-5 py-4">
        <div className="grid size-9 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${role.color} 16%, transparent)`, color: role.color }}>
          <Icon className="size-4.5" />
        </div>
        <div className="min-w-0 flex-1 text-sm font-semibold text-fg">{role.name}</div>
        <ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
      </Link>
      <div className="grid flex-1 grid-cols-2 gap-px bg-line">
        {stats.map((s) => (
          <div key={s.label} className="bg-panel px-5 py-4">
            <div className="text-xs text-muted">{s.label}</div>
            <div className="mt-1 text-xl font-semibold tracking-tight text-fg">{s.value}</div>
            {s.delta != null ? (
              <div className={cx('mt-0.5 text-xs', s.delta > 0 ? 'text-good-text' : s.delta < 0 ? 'text-bad-text' : 'text-faint')}>
                {s.delta === 0 ? (
                  '■ No change vs previous'
                ) : (
                  <>
                    {s.delta > 0 ? '▲ +' : '▼ '}
                    {s.delta}
                    {s.deltaUnit ? ` ${s.deltaUnit}` : ''} <span className="text-faint">vs previous</span>
                  </>
                )}
              </div>
            ) : s.hint ? (
              <div className="mt-0.5 truncate text-xs text-faint">{s.hint}</div>
            ) : null}
            {s.delta != null && s.hint && <div className="truncate text-xs text-faint">{s.hint}</div>}
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3 text-xs text-muted">{footer}</div>
    </Card>
  )
}

function Attention({ icon: Icon, tone, to, children }: { icon: typeof Inbox; tone: 'bad' | 'warn' | 'info'; to: string; children: ReactNode }) {
  const color = tone === 'bad' ? 'text-bad-text' : tone === 'warn' ? 'text-warn' : 'text-info'
  return (
    <li>
      <Link to={to} className="flex items-start gap-2.5 px-5 py-3 hover:bg-tint/[0.03]">
        <Icon className={cx('mt-0.5 size-4 shrink-0', color)} />
        <span className="text-fg">{children}</span>
      </Link>
    </li>
  )
}
