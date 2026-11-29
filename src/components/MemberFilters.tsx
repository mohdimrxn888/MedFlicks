import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { yearRank, yearsFor } from '../lib/countries'
import { AMBASSADOR_STATUS } from '../lib/options'
import type { Ambassador } from '../lib/types'
import { usePhone } from '../lib/useMedia'
import { CountryPicker } from './CountryPicker'
import { Sheet } from './Sheet'
import { Button } from './ui'

export interface MemberFilter {
  q: string
  country: string
  year: string
  status: string
}

export const NO_FILTER: MemberFilter = { q: '', country: '', year: '', status: '' }

export function applyMemberFilter(list: Ambassador[], f: MemberFilter) {
  const needle = f.q.trim().toLowerCase()
  return list.filter((a) => {
    if (f.country && a.country !== f.country) return false
    if (f.year && a.year_of_study !== f.year) return false
    if (f.status && a.status !== f.status) return false
    if (!needle) return true
    return [a.full_name, a.college_name, a.college_city, a.college_state, a.phone, a.referral_code, a.instagram, a.email]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(needle))
  })
}

/** Search + country (with flags) + year (matches the country's MBBS length) + status.
 *  On phones: a search box and a "Filters" button that opens a bottom sheet. */
export interface SortControl {
  value: string
  onChange: (v: string) => void
  options: Array<[value: string, label: string]>
}

export function MemberFilterBar({
  value,
  onChange,
  members,
  showStatus = true,
  sort,
}: {
  value: MemberFilter
  onChange: (f: MemberFilter) => void
  members: Ambassador[]
  showStatus?: boolean
  sort?: SortControl
}) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const counts = useMemo(() => members.reduce<Record<string, number>>((m, a) => ((m[a.country] = (m[a.country] ?? 0) + 1), m), {}), [members])
  const years = useMemo(() => {
    if (value.country) return yearsFor(value.country)
    return [...new Set(members.map((a) => a.year_of_study).filter((y): y is string => !!y))].sort((a, b) => yearRank(a) - yearRank(b))
  }, [members, value.country])
  const set = (patch: Partial<MemberFilter>) => onChange({ ...value, ...patch })
  const active = value.q || value.country || value.year || value.status
  const picked = [value.country, value.year, value.status].filter(Boolean).length

  const searchBox = (
    <div className="relative min-w-[12rem] flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
      <input
        type="search"
        enterKeyHint="search"
        aria-label="Search people"
        className="field pl-9 sm:h-9"
        placeholder={phone ? 'Search name, college…' : 'Search name, college, phone…'}
        value={value.q}
        onChange={(e) => set({ q: e.target.value })}
      />
    </div>
  )
  const country = (
    <CountryPicker value={value.country} allowAll counts={counts} onChange={(c) => set({ country: c, year: c && value.year && !yearsFor(c).includes(value.year) ? '' : value.year })} />
  )
  const year = (
    <select className="field sm:h-9 sm:w-auto" value={value.year} onChange={(e) => set({ year: e.target.value })} aria-label="Year of study">
      <option value="">All years</option>
      {years.map((y) => (
        <option key={y}>{y}</option>
      ))}
    </select>
  )
  const status = showStatus && (
    <select className="field sm:h-9 sm:w-auto" value={value.status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
      <option value="">Any status</option>
      {AMBASSADOR_STATUS.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  )

  const sortSelect = sort && (
    <select className="field sm:h-9 sm:w-auto" value={sort.value} onChange={(e) => sort.onChange(e.target.value)} aria-label="Sort">
      {sort.options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  )

  if (phone) {
    const shown = applyMemberFilter(members, value).length
    return (
      <>
        <div className="flex items-center gap-2">
          {searchBox}
          <button
            onClick={() => setOpen(true)}
            className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-line-strong bg-raised text-fg active:bg-hover"
            aria-label={picked ? `Filters (${picked} on)` : 'Filters'}
          >
            <SlidersHorizontal className="size-5" />
            {picked > 0 && <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">{picked}</span>}
          </button>
        </div>
        <Sheet open={open} onClose={() => setOpen(false)} title={sort ? 'Sort & filter' : 'Filter people'}>
          <div className="space-y-4 px-3 pt-1 pb-2">
            {sortSelect && (
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-muted">Sort by</span>
                {sortSelect}
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-muted">Country of study</span>
              {country}
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-muted">Year of study</span>
              {year}
            </label>
            {status && (
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-muted">Status</span>
                {status}
              </label>
            )}
            <div className="flex gap-2 pt-2">
              <Button className="h-12 flex-1" variant="ghost" onClick={() => onChange({ ...NO_FILTER, q: value.q })} disabled={!picked}>
                Clear
              </Button>
              <Button className="h-12 flex-[2]" variant="primary" onClick={() => setOpen(false)}>
                Show {shown} {shown === 1 ? 'person' : 'people'}
              </Button>
            </div>
          </div>
        </Sheet>
      </>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {searchBox}
      <div className="w-48">{country}</div>
      {year}
      {status}
      {sortSelect}
      {active && (
        <button onClick={() => onChange(NO_FILTER)} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-raised hover:text-fg">
          <X className="size-3.5" /> Clear
        </button>
      )}
    </div>
  )
}
