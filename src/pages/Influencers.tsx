import { ExternalLink, Film, Pencil, Plus, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { WhatsAppButton } from '../components/Contact'
import { CountryLabel, Flag } from '../components/Flag'
import { InviteButton } from '../components/Invite'
import { applyMemberFilter, MemberFilterBar, NO_FILTER, type MemberFilter } from '../components/MemberFilters'
import { PeriodPicker } from '../components/PeriodPicker'
import { Badge, Button, Card, CardHeader, Chips, EmptyState, PageHeader, Spinner, Stat } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { usePeriod } from '../context/period'
import { countryName } from '../lib/countries'
import { fmtDate, inRange, relDays } from '../lib/dates'
import { instaLink, num, safeUrl } from '../lib/format'
import { nameMap, perMemberReels, reelMetrics } from '../lib/metrics'
import { isInfluencer, MEMBER_KIND, optLabel, optTone } from '../lib/options'
import { useAmbassadorForms } from './useAmbassadorForms'

type Sort = 'reels' | 'views' | 'recent' | 'name'

export function Influencers() {
  const { db, loading, lastLoaded } = useData()
  const { canEdit } = useAuth()
  const { period } = usePeriod()
  const forms = useAmbassadorForms()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<MemberFilter>(NO_FILTER)
  const [kind, setKind] = useState('all')
  const [sort, setSort] = useState<Sort>('reels')

  const people = useMemo(() => db.ambassadors.filter((a) => isInfluencer(a.kind)), [db.ambassadors])
  const allTime = useMemo(() => perMemberReels(db), [db])
  const inPeriod = useMemo(() => perMemberReels(db, period), [db, period])

  const rows = useMemo(() => {
    const list = applyMemberFilter(people, filter).filter((a) => kind === 'all' || a.kind === kind)
    return list.sort((a, b) => {
      if (sort === 'name') return a.full_name.localeCompare(b.full_name)
      if (sort === 'views') return allTime(b.id).views - allTime(a.id).views
      if (sort === 'recent') return (allTime(b.id).last ?? '') < (allTime(a.id).last ?? '') ? -1 : 1
      return inPeriod(b.id).reels - inPeriod(a.id).reels || allTime(b.id).reels - allTime(a.id).reels
    })
  }, [people, filter, kind, sort, allTime, inPeriod])

  if (loading && !lastLoaded) return <Spinner />

  const m = reelMetrics(db, period)
  const prev = period.prev ? reelMetrics(db, period.prev) : null
  const prevLabel = period.mode === 'week' ? 'last week' : 'last month'
  const names = nameMap(db.ambassadors)
  const latest = db.reels
    .filter((r) => r.member_id && inRange(r.posted_on, period))
    .sort((a, b) => (a.posted_on < b.posted_on ? 1 : -1))
    .slice(0, 30)

  return (
    <>
      <PageHeader
        title="Influencers"
        subtitle="Creators posting reels with MedFlicks — how many reels each one has made and how they’re doing."
        right={
          <>
            <PeriodPicker />
            {canEdit && <InviteButton />}
            {canEdit && (
              <Button variant="primary" icon={Plus} onClick={() => forms.openReel()} disabled={!people.length}>
                Add reel
              </Button>
            )}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Influencers" value={num(people.length)} hint={`${people.filter((p) => p.status === 'active').length} active`} />
        <Stat label="Reels posted" value={num(m.byMembers)} delta={prev ? m.byMembers - prev.byMembers : null} prevLabel={prevLabel} />
        <Stat label="Reel views" value={num(m.memberViews)} hint={period.label} />
        <Stat label="Creators posting" value={num(m.creators)} hint={`posted at least one reel · ${period.shortLabel ?? period.label}`} />
      </div>

      <Card className="mb-6">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Chips
              value={kind}
              onChange={setKind}
              options={[
                { value: 'all', label: 'All', count: people.length },
                { value: 'influencer', label: 'Influencers', count: people.filter((p) => p.kind === 'influencer').length },
                { value: 'both', label: 'Ambassador + Influencer', count: people.filter((p) => p.kind === 'both').length },
              ]}
            />
          </div>
          <MemberFilterBar
            value={filter}
            onChange={setFilter}
            members={people}
            sort={{
              value: sort,
              onChange: (v) => setSort(v as Sort),
              options: [
                ['reels', 'Most reels'],
                ['views', 'Most views'],
                ['recent', 'Posted recently'],
                ['name', 'Name A–Z'],
              ],
            }}
          />
        </div>

        {people.length ? (
          <>
          {/* phones: one card per creator, reel count on the right */}
          <ul className="divide-y divide-line md:hidden">
            {rows.map((a) => {
              const all = allTime(a.id)
              const cur = inPeriod(a.id)
              return (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3.5">
                  <Link to={`/ambassadors/${a.id}`} className="min-w-0 flex-1 active:opacity-70">
                    <div className="truncate text-[15px] font-medium text-fg">{a.full_name}</div>
                    <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
                      <Flag code={a.country} />
                      <span className="truncate">{[a.year_of_study, a.college_name].filter((x) => x && x !== '—').join(' · ') || countryName(a.country)}</span>
                    </div>
                    <div className="mt-1 truncate text-xs text-faint">
                      {all.reels} all-time{all.views ? ` · ${num(all.views)} views` : ''} · {all.last ? `last ${relDays(all.last)}` : 'no reels yet'}
                    </div>
                  </Link>
                  <div className="w-12 text-center">
                    <div className="text-xl leading-none font-semibold text-fg tabular">{period.mode === 'all' ? all.reels : cur.reels}</div>
                    <div className="mt-1 text-[10px] text-faint uppercase">reels</div>
                  </div>
                  <WhatsAppButton name={a.full_name} phone={a.phone} compact />
                </li>
              )
            })}
          </ul>
          <div className="scrollbar-thin hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-faint">
                  <th className="px-4 py-2.5 font-medium">Influencer</th>
                  <th className="px-4 py-2.5 font-medium">Studies in</th>
                  <th className="px-4 py-2.5 text-right font-medium">Reels {period.mode !== 'all' && <span className="font-normal">({period.shortLabel ?? period.mode})</span>}</th>
                  <th className="px-4 py-2.5 text-right font-medium">All-time reels</th>
                  <th className="px-4 py-2.5 text-right font-medium">Views</th>
                  <th className="px-4 py-2.5 font-medium">Last reel</th>
                  <th className="px-4 py-2.5 text-right font-medium">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((a) => {
                  const all = allTime(a.id)
                  const cur = inPeriod(a.id)
                  const ig = instaLink(a.instagram)
                  return (
                    <tr key={a.id} onClick={() => navigate(`/ambassadors/${a.id}`)} className="cursor-pointer transition-colors hover:bg-tint/[0.035]">
                      <td className="px-4 py-3">
                        <Link to={`/ambassadors/${a.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-fg hover:underline">
                          {a.full_name}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          {a.kind === 'both' && <Badge tone={optTone(MEMBER_KIND, a.kind)}>{optLabel(MEMBER_KIND, a.kind)}</Badge>}
                          {ig ? (
                            <a href={ig} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="truncate text-info hover:underline">
                              {a.instagram}
                            </a>
                          ) : (
                            <span className="text-faint">No Instagram</span>
                          )}
                        </div>
                      </td>
                      <td className="max-w-[15rem] px-4 py-3">
                        <CountryLabel code={a.country} className="text-fg" />
                        <div className="truncate text-xs text-muted">{[a.year_of_study, a.college_name].filter((x) => x && x !== '—').join(' · ')}</div>
                      </td>
                      <td className="px-4 py-3 text-right text-base font-semibold text-fg tabular">{period.mode === 'all' ? all.reels : cur.reels}</td>
                      <td className="px-4 py-3 text-right text-muted tabular">{all.reels}</td>
                      <td className="px-4 py-3 text-right text-fg tabular">{all.views ? num(all.views) : '—'}</td>
                      <td className="px-4 py-3 text-muted">{all.last ? relDays(all.last) : 'none yet'}</td>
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
          {!rows.length && <p className="px-4 py-8 text-center text-sm text-muted">No influencers match these filters.</p>}
          </>
        ) : (
          <EmptyState icon={Sparkles} title="No influencers yet" text="Send the Invite link — anyone who joins as an Influencer (or Ambassador + Influencer) shows up here." action={canEdit && <InviteButton variant="primary" />} />
        )}
      </Card>

      <Card>
        <CardHeader title="Latest reels" subtitle={period.mode === 'all' ? 'All time' : period.label} />
        {latest.length ? (
          <ul className="divide-y divide-line">
            {latest.map((r) => {
              const url = safeUrl(r.url)
              return (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/12 text-brand-hi">
                    <Film className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-fg">{r.title}</div>
                    <div className="truncate text-xs text-faint">
                      {names.get(r.member_id!) ?? '—'} · {fmtDate(r.posted_on)}
                      {r.views != null && ` · ${num(r.views)} views`}
                    </div>
                  </div>
                  {url && (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="-my-2 inline-flex items-center gap-1 py-2 text-[13px] text-info hover:underline sm:text-xs">
                      <ExternalLink className="size-3.5 sm:size-3" /> Open
                    </a>
                  )}
                  {canEdit && (
                    <button onClick={() => forms.openReel(r)} className="grid size-10 cursor-pointer place-items-center rounded-lg text-faint hover:bg-raised hover:text-fg sm:size-7 sm:rounded-md" aria-label="Edit reel">
                      <Pencil className="size-4 sm:size-3.5" />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState icon={Film} title={period.mode === 'all' ? 'No reels yet' : 'No reels in this period'} text="Influencers add their reels from their own space, or you can add them here." />
        )}
      </Card>

      {forms.modal}
    </>
  )
}
