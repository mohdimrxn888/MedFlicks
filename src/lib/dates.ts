import {
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns'

export type PeriodMode = 'week' | 'month' | 'all'

export interface Range {
  start: string | null
  end: string | null
}

export interface Period extends Range {
  mode: PeriodMode
  label: string
  shortLabel: string
  prev: Range | null
  isCurrent: boolean
}

const WEEK = { weekStartsOn: 1 as const }

export const iso = (d: Date) => format(d, 'yyyy-MM-dd')
export const todayIso = () => iso(new Date())

/** timestamptz → local calendar day */
export const dayOf = (ts: string) => iso(new Date(ts))

export function inRange(date: string | null | undefined, r: Range): boolean {
  if (!date) return false
  if (r.start && date < r.start) return false
  if (r.end && date > r.end) return false
  return true
}

export function getPeriod(mode: PeriodMode, anchor: Date): Period {
  const now = new Date()
  if (mode === 'week') {
    const s = startOfWeek(anchor, WEEK)
    const e = endOfWeek(anchor, WEEK)
    const ps = subWeeks(s, 1)
    const sameYear = format(s, 'yyyy') === format(e, 'yyyy')
    return {
      mode,
      start: iso(s),
      end: iso(e),
      label: `${format(s, sameYear ? 'd MMM' : 'd MMM yyyy')} – ${format(e, 'd MMM yyyy')}`,
      shortLabel: `Week of ${format(s, 'd MMM')}`,
      prev: { start: iso(ps), end: iso(endOfWeek(ps, WEEK)) },
      isCurrent: iso(s) === iso(startOfWeek(now, WEEK)),
    }
  }
  if (mode === 'month') {
    const s = startOfMonth(anchor)
    const ps = subMonths(s, 1)
    return {
      mode,
      start: iso(s),
      end: iso(endOfMonth(anchor)),
      label: format(s, 'MMMM yyyy'),
      shortLabel: format(s, 'MMM yyyy'),
      prev: { start: iso(ps), end: iso(endOfMonth(ps)) },
      isCurrent: iso(s) === iso(startOfMonth(now)),
    }
  }
  return { mode, start: null, end: null, label: 'All time', shortLabel: 'All time', prev: null, isCurrent: true }
}

export function shiftAnchor(mode: PeriodMode, anchor: Date, dir: 1 | -1): Date {
  if (mode === 'week') return addWeeks(anchor, dir)
  if (mode === 'month') return addMonths(anchor, dir)
  return anchor
}

export interface Bucket extends Range {
  start: string
  end: string
  label: string
  longLabel: string
}

/** The last `n` weeks (or months) ending with the one containing `anchor`. */
export function buckets(mode: 'week' | 'month', n: number, anchor: Date): Bucket[] {
  const out: Bucket[] = []
  for (let i = n - 1; i >= 0; i--) {
    if (mode === 'week') {
      const s = startOfWeek(subWeeks(anchor, i), WEEK)
      const e = endOfWeek(s, WEEK)
      out.push({ start: iso(s), end: iso(e), label: format(s, 'd MMM'), longLabel: `${format(s, 'd MMM')} – ${format(e, 'd MMM yyyy')}` })
    } else {
      const s = startOfMonth(subMonths(anchor, i))
      out.push({ start: iso(s), end: iso(endOfMonth(s)), label: format(s, 'MMM'), longLabel: format(s, 'MMMM yyyy') })
    }
  }
  return out
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return '—'
  return format(parseISO(d), 'd MMM yyyy')
}

export function fmtDay(d: string | null | undefined): string {
  if (!d) return '—'
  return format(parseISO(d), 'EEE, d MMM')
}

export function daysSince(d: string | null | undefined): number | null {
  if (!d) return null
  return differenceInCalendarDays(new Date(), parseISO(d))
}

export function addDaysIso(d: string, days: number): string {
  const date = parseISO(d)
  date.setDate(date.getDate() + days)
  return iso(date)
}

export function relDays(d: string | null | undefined): string {
  const n = daysSince(d)
  if (n == null) return 'never'
  if (n === 0) return 'today'
  if (n === 1) return 'yesterday'
  if (n === -1) return 'tomorrow'
  if (n < 0) return `in ${-n} days`
  return `${n} days ago`
}
