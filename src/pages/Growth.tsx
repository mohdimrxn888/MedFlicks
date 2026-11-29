import { ExternalLink, Lightbulb, Pencil, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FormModal, type FormSpec } from '../components/RecordForm'
import { PeriodPicker } from '../components/PeriodPicker'
import { RoleScope } from '../components/RoleScope'
import { Badge, Button, Card, Chips, EmptyState, PageHeader, Spinner, Stat } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { fmtDate, inRange, todayIso } from '../lib/dates'
import { safeUrl } from '../lib/format'
import { GROWTH_FIELDS } from '../lib/forms'
import { growthMetrics } from '../lib/metrics'
import { GROWTH_CATEGORY, GROWTH_STATUS, optLabel, optTone, PLATFORM, TARGET_METRIC } from '../lib/options'
import { roleOf } from '../lib/roles'
import type { Contribution } from '../lib/types'

const role = roleOf('growth')

export function Growth() {
  const { db, loading, lastLoaded, create, update, remove } = useData()
  const { canEdit } = useAuth()
  const { period } = usePeriod()
  const toast = useToast()
  const [spec, setSpec] = useState<FormSpec | null>(null)
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')

  const inPeriod = useMemo(
    () => db.growth_contributions.filter((g) => inRange(g.contributed_on, period)).sort((a, b) => (a.contributed_on < b.contributed_on ? 1 : a.contributed_on > b.contributed_on ? -1 : a.created_at < b.created_at ? 1 : -1)),
    [db.growth_contributions, period],
  )
  const rows = inPeriod.filter((g) => {
    if (category !== 'all' && g.category !== category) return false
    if (status && g.status !== status) return false
    const n = q.trim().toLowerCase()
    return !n || [g.title, g.details, g.creator_name, g.outcome].some((v) => v?.toLowerCase().includes(n))
  })

  if (loading && !lastLoaded) return <Spinner />

  const m = growthMetrics(db, period)
  const mPrev = period.prev ? growthMetrics(db, period.prev) : null
  const prevLabel = period.mode === 'week' ? 'last week' : 'last month'

  const open = (g?: Contribution, preset?: string) =>
    setSpec({
      title: g ? 'Edit contribution' : 'Add contribution',
      subtitle: 'Hooks, formats, trends, audio, creator feedback, automation and growth ideas.',
      fields: GROWTH_FIELDS,
      initial: g ?? { contributed_on: todayIso(), category: preset && preset !== 'all' ? preset : 'hook', platform: 'instagram', status: 'submitted' },
      submitLabel: g ? 'Save changes' : 'Add',
      onSubmit: async (d) => {
        if (g) await update('growth_contributions', g.id, d as Partial<Contribution>)
        else await create('growth_contributions', d as Partial<Contribution>)
        toast(g ? 'Contribution updated' : 'Contribution added')
      },
      onDelete: g
        ? async () => {
            await remove('growth_contributions', g.id)
            toast('Contribution deleted')
          }
        : undefined,
    })

  const setItemStatus = async (g: Contribution, s: string) => {
    try {
      await update('growth_contributions', g.id, { status: s as Contribution['status'] })
      toast(`Marked as ${optLabel(GROWTH_STATUS, s).toLowerCase()}`)
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  return (
    <>
      <PageHeader role={role} title={role.name} subtitle={role.summary} right={<PeriodPicker />} />
      <RoleScope role={role} />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat label="Contributions" value={m.total} delta={mPrev ? m.total - mPrev.total : null} prevLabel={prevLabel} />
        <Stat label="Accepted or implemented" value={m.accepted} delta={mPrev ? m.accepted - mPrev.accepted : null} prevLabel={prevLabel} />
        <Stat label="Implemented" value={m.implemented} hint="made it into content" />
        <Stat label="Creator feedback" value={m.creatorFeedback} hint="reviews of creators’ content" />
        <Stat label="Acceptance rate" value={m.acceptanceRate == null ? '—' : `${m.acceptanceRate}%`} hint="of ideas with a decision" />
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips
          value={category}
          onChange={setCategory}
          options={[{ value: 'all', label: 'All', count: inPeriod.length }, ...m.byCategory.map((c) => ({ value: c.value, label: c.label, count: c.count }))]}
        />
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[11rem] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
            <input className="field h-9 pl-9" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="field h-9 w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {GROWTH_STATUS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {canEdit && (
            <Button variant="primary" icon={Plus} onClick={() => open(undefined, category)}>
              Add contribution
            </Button>
          )}
        </div>
      </div>

      {rows.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((g) => {
            const link = safeUrl(g.link)
            return (
              <Card key={g.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <Badge dot={role.color}>{optLabel(GROWTH_CATEGORY, g.category)}</Badge>
                  <div className="flex items-center gap-1">
                    {canEdit ? (
                      <select
                        value={g.status}
                        onChange={(e) => setItemStatus(g, e.target.value)}
                        className="field h-7 w-auto py-0 pr-8 pl-2 text-xs"
                        aria-label="Status"
                      >
                        {GROWTH_STATUS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge tone={optTone(GROWTH_STATUS, g.status)}>{optLabel(GROWTH_STATUS, g.status)}</Badge>
                    )}
                    {canEdit && (
                      <button onClick={() => open(g)} className="cursor-pointer rounded-md p-1.5 text-faint hover:bg-raised hover:text-fg" aria-label="Edit">
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="mt-3 text-sm font-medium text-fg">{g.title}</h3>
                {g.details && <p className="mt-1.5 line-clamp-4 text-sm whitespace-pre-line text-muted">{g.details}</p>}
                {g.outcome && (
                  <p className="mt-2.5 rounded-lg bg-raised px-3 py-2 text-xs text-muted">
                    <span className="font-medium text-fg">Outcome: </span>
                    {g.outcome}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-faint">
                  <span className="tabular">{fmtDate(g.contributed_on)}</span>
                  {g.platform && <span>{optLabel(PLATFORM, g.platform)}</span>}
                  {g.target_metric && <span>↑ {optLabel(TARGET_METRIC, g.target_metric)}</span>}
                  {g.creator_name && <span>Creator: {g.creator_name}</span>}
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-info hover:underline">
                      <ExternalLink className="size-3" /> Reference
                    </a>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Lightbulb}
            title={inPeriod.length ? 'Nothing matches these filters' : `No contributions ${period.mode === 'all' ? 'yet' : `in ${period.label}`}`}
            text={inPeriod.length ? undefined : 'Log every hook, trend, audio, creator review or automation idea you share with the team.'}
            action={canEdit && !inPeriod.length && <Button variant="primary" icon={Plus} onClick={() => open()}>Add contribution</Button>}
          />
        </Card>
      )}

      <FormModal spec={spec} onClose={() => setSpec(null)} />
    </>
  )
}
