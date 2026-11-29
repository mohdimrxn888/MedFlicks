import { ExternalLink, IndianRupee, Megaphone, MessageSquareText, Pencil, Plus, UserPlus, Users, Workflow } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { WhatsAppButton } from '../components/Contact'
import { CountryLabel, Flag } from '../components/Flag'
import { InviteButton } from '../components/Invite'
import { applyMemberFilter, MemberFilterBar, NO_FILTER, type MemberFilter } from '../components/MemberFilters'
import { PeriodPicker } from '../components/PeriodPicker'
import { Badge, Button, Card, Chips, EmptyState, PageHeader, Spinner, Stat, Tabs, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { countryName } from '../lib/countries'
import { dayOf, daysSince, fmtDate, inRange, relDays } from '../lib/dates'
import { inr, num, safeUrl } from '../lib/format'
import { ambassadorMetrics, nameMap, perAmbassador } from '../lib/metrics'
import {
  ACTIVITY_KIND,
  AMBASSADOR_STATUS,
  FEEDBACK_CATEGORY,
  FEEDBACK_SOURCE,
  MEMBER_KIND,
  optLabel,
  optTone,
  UPDATE_KIND,
} from '../lib/options'
import { roleOf } from '../lib/roles'
import type { Activity, AmbUpdate, Feedback, Sale } from '../lib/types'
import { useAmbassadorForms } from './useAmbassadorForms'

type Tab = 'roster' | 'works' | 'sales' | 'feedback' | 'updates'
type Sort = 'recent' | 'name' | 'sales' | 'works' | 'contact'
const role = roleOf('amb')

export function Ambassadors() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'roster'
  const setTab = (t: Tab) => setParams(t === 'roster' ? {} : { tab: t }, { replace: true })

  const { db, loading, lastLoaded } = useData()
  const { canEdit } = useAuth()
  const { period } = usePeriod()
  const forms = useAmbassadorForms()

  const m = ambassadorMetrics(db, period)
  const mPrev = period.prev ? ambassadorMetrics(db, period.prev) : null
  const prevLabel = period.mode === 'week' ? 'last week' : 'last month'
  const delta = (a: number, b?: number) => (b == null ? null : a - b)

  if (loading && !lastLoaded) return <Spinner />

  const counts = {
    works: db.ambassador_activities.filter((x) => inRange(x.activity_date, period)).length,
    sales: db.ambassador_sales.filter((x) => inRange(x.sale_date, period)).length,
    feedback: db.feedback.filter((x) => inRange(x.received_on, period)).length,
    updates: db.ambassador_updates.filter((x) => inRange(x.sent_on, period)).length,
  }

  const addButton = canEdit
    ? {
        roster: <Button variant="primary" icon={UserPlus} onClick={() => forms.openAmbassador()}>Add person</Button>,
        works: <Button variant="primary" icon={Plus} onClick={() => forms.openActivity()} disabled={!db.ambassadors.length}>Log work</Button>,
        sales: <Button variant="primary" icon={Plus} onClick={() => forms.openSale()} disabled={!db.ambassadors.length}>Record sale</Button>,
        feedback: <Button variant="primary" icon={Plus} onClick={() => forms.openFeedback()}>Add feedback</Button>,
        updates: <Button variant="primary" icon={Plus} onClick={() => forms.openUpdate()}>Post announcement</Button>,
      }[tab]
    : null

  return (
    <>
      <PageHeader
        role={role}
        title={role.name}
        subtitle={role.summary}
        right={
          <>
            <PeriodPicker />
            {canEdit && <InviteButton />}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="People onboarded" value={num(m.total)} hint={`${m.active} active · ${m.influencers} influencers`} />
        <Stat label="Added" value={num(m.added)} delta={delta(m.added, mPrev?.added)} prevLabel={prevLabel} />
        <Stat label="Works logged" value={num(m.works)} delta={delta(m.works, mPrev?.works)} prevLabel={prevLabel} />
        <Stat label="Students reached" value={num(m.reach)} delta={delta(m.reach, mPrev?.reach)} prevLabel={prevLabel} />
        <Stat label="Sales" value={inr(m.revenue)} hint={`${m.salesCount} sales · ${m.units} units`} />
        <Stat label="Announcements · feedback" value={`${m.updates} · ${m.feedback}`} hint="sent · collected" />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'roster', label: 'Roster', count: db.ambassadors.length },
            { value: 'works', label: 'Works done', count: counts.works },
            { value: 'sales', label: 'Sales', count: counts.sales },
            { value: 'feedback', label: 'Feedback', count: counts.feedback },
            { value: 'updates', label: 'Announcements', count: counts.updates },
          ]}
        />
        {addButton}
      </div>

      {tab === 'roster' && <Roster onAdd={() => forms.openAmbassador()} />}
      {tab === 'works' && <WorksTab onEdit={(x) => forms.openActivity(x)} />}
      {tab === 'sales' && <SalesTab onEdit={(x) => forms.openSale(x)} />}
      {tab === 'feedback' && <FeedbackTab onEdit={(x) => forms.openFeedback(x)} />}
      {tab === 'updates' && <UpdatesTab onEdit={(x) => forms.openUpdate(x)} />}

      {forms.modal}
    </>
  )
}

// ---------------------------------------------------------------------------
function Roster({ onAdd }: { onAdd: () => void }) {
  const { db } = useData()
  const { canEdit } = useAuth()
  const { period } = usePeriod()
  const navigate = useNavigate()
  const [kind, setKind] = useState('all')
  const [filter, setFilter] = useState<MemberFilter>(NO_FILTER)
  const [sort, setSort] = useState<Sort>('recent')

  const allTime = useMemo(() => perAmbassador(db), [db])
  const inPeriod = useMemo(() => perAmbassador(db, period), [db, period])

  const rows = useMemo(() => {
    const list = applyMemberFilter(db.ambassadors, filter).filter((a) => kind === 'all' || a.kind === kind)
    const s = (id: string) => allTime(id)
    return list.sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.full_name.localeCompare(b.full_name)
        case 'sales':
          return s(b.id).revenue - s(a.id).revenue
        case 'works':
          return s(b.id).works - s(a.id).works
        case 'contact':
          return (a.last_contacted_on ?? '') < (b.last_contacted_on ?? '') ? -1 : 1
        default:
          return a.created_at < b.created_at ? 1 : -1
      }
    })
  }, [db.ambassadors, filter, kind, sort, allTime])

  if (!db.ambassadors.length)
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="No one onboarded yet"
          text="Send the Invite link so ambassadors and influencers can sign up themselves, or add prospects as you reach out."
          action={
            canEdit && (
              <div className="flex gap-2">
                <InviteButton variant="primary" />
                <Button icon={UserPlus} onClick={onAdd}>
                  Add manually
                </Button>
              </div>
            )
          }
        />
      </Card>
    )

  const kindLabel: Record<string, string> = { ambassador: 'Campus ambassadors', influencer: 'Influencers', both: 'Both' }

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Chips
            value={kind}
            onChange={setKind}
            options={[
              { value: 'all', label: 'Everyone', count: db.ambassadors.length },
              ...MEMBER_KIND.map((k) => ({ value: k.value, label: kindLabel[k.value], count: db.ambassadors.filter((a) => a.kind === k.value).length })),
            ]}
          />
        </div>
        <MemberFilterBar
          value={filter}
          onChange={setFilter}
          members={db.ambassadors}
          sort={{
            value: sort,
            onChange: (v) => setSort(v as Sort),
            options: [
              ['recent', 'Recently added'],
              ['name', 'Name A–Z'],
              ['sales', 'Most sales'],
              ['works', 'Most works'],
              ['contact', 'Longest since contact'],
            ],
          }}
        />
      </div>

      {/* phones: one tappable card per person */}
      <ul className="divide-y divide-line md:hidden">
        {rows.map((a) => {
          const all = allTime(a.id)
          const since = daysSince(a.last_contacted_on)
          const stale = (a.status === 'active' || a.status === 'onboarding') && (since == null || since >= 14)
          return (
            <li key={a.id} className="flex items-center gap-3 px-4 py-3.5">
              <Link to={`/ambassadors/${a.id}`} className="min-w-0 flex-1 active:opacity-70">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-medium text-fg">{a.full_name}</span>
                  <Badge tone={optTone(AMBASSADOR_STATUS, a.status)}>{optLabel(AMBASSADOR_STATUS, a.status)}</Badge>
                </div>
                <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
                  <Flag code={a.country} />
                  <span className="truncate">{[a.college_name, a.year_of_study].filter((x) => x && x !== '—').join(' · ') || countryName(a.country)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-faint">
                  <Badge tone={optTone(MEMBER_KIND, a.kind)}>{optLabel(MEMBER_KIND, a.kind)}</Badge>
                  <span className="tabular">{all.works} {all.works === 1 ? 'work' : 'works'}</span>
                  {all.sales > 0 && <span className="tabular">{inr(all.revenue)}</span>}
                  <span className={stale ? 'text-warn' : undefined}>{stale ? 'Follow up · ' : ''}{a.last_contacted_on ? `contacted ${relDays(a.last_contacted_on)}` : 'not contacted yet'}</span>
                </div>
              </Link>
              <WhatsAppButton name={a.full_name} phone={a.phone} compact />
            </li>
          )
        })}
      </ul>

      <div className="scrollbar-thin hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-faint">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Studies in</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 text-right font-medium">Works</th>
              <th className="px-4 py-2.5 text-right font-medium">Sales</th>
              <th className="px-4 py-2.5 font-medium">Last contacted</th>
              <th className="px-4 py-2.5 text-right font-medium">Contact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((a) => {
              const all = allTime(a.id)
              const cur = inPeriod(a.id)
              const since = daysSince(a.last_contacted_on)
              const stale = (a.status === 'active' || a.status === 'onboarding') && (since == null || since >= 14)
              return (
                <tr key={a.id} onClick={() => navigate(`/ambassadors/${a.id}`)} className="cursor-pointer transition-colors hover:bg-tint/[0.035]">
                  <td className="px-4 py-3">
                    <Link to={`/ambassadors/${a.id}`} className="font-medium text-fg hover:underline" onClick={(e) => e.stopPropagation()}>
                      {a.full_name}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <Badge tone={optTone(MEMBER_KIND, a.kind)}>{optLabel(MEMBER_KIND, a.kind)}</Badge>
                      {a.year_of_study && <span className="text-xs text-muted">{a.year_of_study}</span>}
                    </div>
                  </td>
                  <td className="max-w-[17rem] px-4 py-3">
                    <div className="truncate text-fg">{a.college_name}</div>
                    <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                      <CountryLabel code={a.country} />
                      {a.college_city && <span className="truncate">· {a.college_city}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={optTone(AMBASSADOR_STATUS, a.status)}>{optLabel(AMBASSADOR_STATUS, a.status)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right tabular">
                    <div className="text-fg">{all.works}</div>
                    {period.mode !== 'all' && <div className="text-xs text-faint">{cur.works} this {period.mode}</div>}
                  </td>
                  <td className="px-4 py-3 text-right tabular">
                    <div className="text-fg">{inr(all.revenue)}</div>
                    <div className="text-xs text-faint">{all.sales} sales</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cx('text-sm', stale ? 'text-warn' : 'text-muted')}>{relDays(a.last_contacted_on)}</span>
                    {stale && <div className="text-[11px] text-warn">Follow up</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <WhatsAppButton name={a.full_name} phone={a.phone} />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="px-4 py-8 text-center text-sm text-muted">No one matches these filters.</p>}
    </Card>
  )
}

// ---------------------------------------------------------------------------
function EditCell({ onClick }: { onClick: () => void }) {
  const { canEdit } = useAuth()
  if (!canEdit) return null
  return (
    <button onClick={onClick} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-faint hover:bg-raised hover:text-fg sm:size-7 sm:rounded-md" aria-label="Edit">
      <Pencil className="size-4 sm:size-3.5" />
    </button>
  )
}

function PeriodEmpty({ icon, what }: { icon: typeof Users; what: string }) {
  const { period } = usePeriod()
  return (
    <Card>
      <EmptyState icon={icon} title={`No ${what} ${period.mode === 'all' ? 'yet' : `in ${period.label}`}`} text={period.mode !== 'all' ? 'Try another week or month, or switch to All time.' : undefined} />
    </Card>
  )
}

function WorksTab({ onEdit }: { onEdit: (x: Activity) => void }) {
  const { db } = useData()
  const { period } = usePeriod()
  const names = nameMap(db.ambassadors)
  const rows = db.ambassador_activities.filter((x) => inRange(x.activity_date, period)).sort((a, b) => (a.activity_date < b.activity_date ? 1 : -1))
  if (!rows.length) return <PeriodEmpty icon={Workflow} what="works logged" />
  return (
    <Card>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((x) => {
          const link = safeUrl(x.link)
          return (
            <li key={x.id} className="flex items-start gap-2 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
                  <Badge tone={optTone(ACTIVITY_KIND, x.kind)}>{optLabel(ACTIVITY_KIND, x.kind)}</Badge>
                  <span className="tabular">{fmtDate(x.activity_date)}</span>
                  {x.students_reached != null && <span className="tabular">· {num(x.students_reached)} reached</span>}
                </div>
                <div className="mt-1.5 text-[15px] text-fg">{x.title}</div>
                {x.details && <div className="mt-0.5 line-clamp-2 text-[13px] text-muted">{x.details}</div>}
                <div className="mt-1.5 flex items-center gap-3 text-[13px]">
                  <Link to={`/ambassadors/${x.ambassador_id}`} className="font-medium text-fg">
                    {names.get(x.ambassador_id) ?? '—'}
                  </Link>
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-info">
                      <ExternalLink className="size-3.5" /> Proof
                    </a>
                  )}
                </div>
              </div>
              <EditCell onClick={() => onEdit(x)} />
            </li>
          )
        })}
      </ul>
      <div className="scrollbar-thin hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-faint">
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Ambassador</th>
              <th className="px-4 py-2.5 font-medium">Type</th>
              <th className="px-4 py-2.5 font-medium">What was done</th>
              <th className="px-4 py-2.5 text-right font-medium">Reach</th>
              <th className="w-10 px-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((x) => {
              const link = safeUrl(x.link)
              return (
                <tr key={x.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-muted tabular">{fmtDate(x.activity_date)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/ambassadors/${x.ambassador_id}`} className="text-fg hover:underline">
                      {names.get(x.ambassador_id) ?? '—'}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={optTone(ACTIVITY_KIND, x.kind)}>{optLabel(ACTIVITY_KIND, x.kind)}</Badge>
                  </td>
                  <td className="max-w-md px-4 py-3">
                    <div className="text-fg">{x.title}</div>
                    {x.details && <div className="mt-0.5 line-clamp-2 text-xs text-muted">{x.details}</div>}
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-info hover:underline">
                        <ExternalLink className="size-3" /> Proof
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-fg tabular">{x.students_reached != null ? num(x.students_reached) : '—'}</td>
                  <td className="px-2 py-2">
                    <EditCell onClick={() => onEdit(x)} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function SalesTab({ onEdit }: { onEdit: (x: Sale) => void }) {
  const { db } = useData()
  const { period } = usePeriod()
  const names = nameMap(db.ambassadors)
  const rows = db.ambassador_sales.filter((x) => inRange(x.sale_date, period)).sort((a, b) => (a.sale_date < b.sale_date ? 1 : -1))
  if (!rows.length) return <PeriodEmpty icon={IndianRupee} what="sales" />
  const total = rows.reduce((t, s) => t + Number(s.amount), 0)
  const units = rows.reduce((t, s) => t + s.quantity, 0)
  return (
    <Card>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((s) => (
          <li key={s.id} className="flex items-center gap-2 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] text-fg">{s.product || 'Sale'}</div>
              <div className="mt-0.5 truncate text-[13px] text-muted">
                <Link to={`/ambassadors/${s.ambassador_id}`} className="text-fg">
                  {names.get(s.ambassador_id) ?? '—'}
                </Link>{' '}
                · {fmtDate(s.sale_date)}
                {s.referral_code && ` · ${s.referral_code}`}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[15px] font-semibold text-fg tabular">{inr(s.amount)}</div>
              <div className="text-xs text-faint tabular">× {s.quantity}</div>
            </div>
            <EditCell onClick={() => onEdit(s)} />
          </li>
        ))}
        <li className="flex justify-between px-4 py-3 text-sm font-medium">
          <span className="text-muted">
            Total · {rows.length} sales · {units} units
          </span>
          <span className="text-fg tabular">{inr(total)}</span>
        </li>
      </ul>
      <div className="scrollbar-thin hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-faint">
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Ambassador</th>
              <th className="px-4 py-2.5 font-medium">Product</th>
              <th className="px-4 py-2.5 font-medium">Code</th>
              <th className="px-4 py-2.5 text-right font-medium">Qty</th>
              <th className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th className="w-10 px-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 whitespace-nowrap text-muted tabular">{fmtDate(s.sale_date)}</td>
                <td className="px-4 py-3">
                  <Link to={`/ambassadors/${s.ambassador_id}`} className="text-fg hover:underline">
                    {names.get(s.ambassador_id) ?? '—'}
                  </Link>
                </td>
                <td className="px-4 py-3 text-fg">
                  {s.product || '—'}
                  {s.notes && <div className="text-xs text-muted">{s.notes}</div>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted">{s.referral_code || '—'}</td>
                <td className="px-4 py-3 text-right text-fg tabular">{s.quantity}</td>
                <td className="px-4 py-3 text-right text-fg tabular">{inr(s.amount)}</td>
                <td className="px-2 py-2">
                  <EditCell onClick={() => onEdit(s)} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line-strong font-medium">
              <td className="px-4 py-3 text-muted" colSpan={4}>
                Total · {rows.length} sales
              </td>
              <td className="px-4 py-3 text-right text-fg tabular">{units}</td>
              <td className="px-4 py-3 text-right text-fg tabular">{inr(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  )
}

function FeedbackTab({ onEdit }: { onEdit: (x: Feedback) => void }) {
  const { db } = useData()
  const { period } = usePeriod()
  const names = nameMap(db.ambassadors)
  const rows = db.feedback.filter((x) => inRange(x.received_on, period)).sort((a, b) => (a.received_on < b.received_on ? 1 : -1))
  if (!rows.length) return <PeriodEmpty icon={MessageSquareText} what="feedback" />
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {rows.map((f) => (
        <Card key={f.id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge>{optLabel(FEEDBACK_CATEGORY, f.category)}</Badge>
              <Badge tone="info">{optLabel(FEEDBACK_SOURCE, f.source)}</Badge>
              {f.shared_with_team ? <Badge tone="good">Shared with team</Badge> : <Badge tone="warn">Not shared yet</Badge>}
            </div>
            <EditCell onClick={() => onEdit(f)} />
          </div>
          <p className="mt-3 text-sm text-fg">{f.summary}</p>
          {f.action_taken && (
            <p className="mt-2 rounded-lg bg-raised px-3 py-2 text-xs text-muted">
              <span className="font-medium text-fg">Action: </span>
              {f.action_taken}
            </p>
          )}
          <div className="mt-3 text-xs text-faint">
            {fmtDate(f.received_on)}
            {f.ambassador_id && names.get(f.ambassador_id) && (
              <>
                {' · via '}
                <Link to={`/ambassadors/${f.ambassador_id}`} className="text-muted hover:underline">
                  {names.get(f.ambassador_id)}
                </Link>
              </>
            )}
            {f.college && ` · ${f.college}`}
          </div>
        </Card>
      ))}
    </div>
  )
}

function UpdatesTab({ onEdit }: { onEdit: (x: AmbUpdate) => void }) {
  const { db } = useData()
  const { period } = usePeriod()
  const rows = db.ambassador_updates.filter((x) => inRange(x.sent_on, period)).sort((a, b) => (a.sent_on < b.sent_on ? 1 : -1))
  if (!rows.length) return <PeriodEmpty icon={Megaphone} what="announcements" />
  return (
    <Card>
      <ul className="divide-y divide-line">
        {rows.map((u) => (
          <li key={u.id} className="flex items-start gap-4 px-5 py-4">
            <div className="w-24 shrink-0 text-xs text-muted tabular">{fmtDate(u.sent_on)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={optTone(UPDATE_KIND, u.kind)}>{optLabel(UPDATE_KIND, u.kind)}</Badge>
                <span className="text-sm font-medium text-fg">{u.title}</span>
              </div>
              {u.message && <p className="mt-1.5 text-sm whitespace-pre-line text-muted">{u.message}</p>}
              <div className="mt-1.5 text-xs text-faint">
                {[u.audience, u.recipients != null ? `${u.recipients} recipients` : null, `logged ${fmtDate(dayOf(u.created_at))}`].filter(Boolean).join(' · ')}
              </div>
            </div>
            <EditCell onClick={() => onEdit(u)} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
