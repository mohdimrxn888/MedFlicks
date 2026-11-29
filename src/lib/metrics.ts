import { dayOf, inRange, todayIso, addDaysIso, type Range } from './dates'
import { inr, num } from './format'
import { countryName } from './countries'
import { ACTIVITY_KIND, AMBASSADOR_STATUS, GROWTH_CATEGORY, GROWTH_STATUS, isInfluencer, MEMBER_KIND, optLabel, SESSION_STATUS, UPDATE_KIND } from './options'
import type { RoleKey } from './roles'
import type { Ambassador, Db, TableName } from './types'

// ---------------------------------------------------------------------------
// A unified, dated list of everything that counts as "work done".
// ---------------------------------------------------------------------------
export interface WorkItem {
  id: string
  table: TableName
  role: RoleKey
  date: string
  kind: string
  title: string
  meta: string
  href: string
}

export function workItems(db: Db): WorkItem[] {
  const ambName = nameMap(db.ambassadors)
  const sessionTitle = new Map(db.originals_sessions.map((s) => [s.id, s.title]))
  const items: WorkItem[] = []

  for (const a of db.ambassadors)
    items.push({
      id: a.id, table: 'ambassadors', role: 'amb', date: dayOf(a.created_at), kind: a.user_id ? `${optLabel(MEMBER_KIND, a.kind)} joined` : `${optLabel(MEMBER_KIND, a.kind)} added`,
      title: a.full_name, meta: `${a.college_name} · ${countryName(a.country)} · ${optLabel(AMBASSADOR_STATUS, a.status)}`, href: `/ambassadors/${a.id}`,
    })
  for (const x of db.ambassador_activities)
    items.push({
      id: x.id, table: 'ambassador_activities', role: 'amb', date: x.activity_date, kind: optLabel(ACTIVITY_KIND, x.kind),
      title: x.title,
      meta: [ambName.get(x.ambassador_id), x.students_reached ? `${num(x.students_reached)} students reached` : null].filter(Boolean).join(' · '),
      href: `/ambassadors/${x.ambassador_id}`,
    })
  for (const s of db.ambassador_sales)
    items.push({
      id: s.id, table: 'ambassador_sales', role: 'amb', date: s.sale_date, kind: 'Sale',
      title: `${inr(s.amount)} · ${s.quantity} × ${s.product || 'sale'}`, meta: ambName.get(s.ambassador_id) ?? '', href: `/ambassadors/${s.ambassador_id}`,
    })
  for (const u of db.ambassador_updates)
    items.push({
      id: u.id, table: 'ambassador_updates', role: 'amb', date: u.sent_on, kind: optLabel(UPDATE_KIND, u.kind),
      title: u.title, meta: [u.audience, u.recipients ? `${u.recipients} recipients` : null].filter(Boolean).join(' · '), href: '/ambassadors?tab=updates',
    })
  for (const f of db.feedback)
    items.push({
      id: f.id, table: 'feedback', role: 'amb', date: f.received_on, kind: 'Feedback collected',
      title: f.summary, meta: [f.source === 'student' ? 'From a student' : f.source === 'ambassador' ? 'From an ambassador' : 'Other source', f.college].filter(Boolean).join(' · '),
      href: '/ambassadors?tab=feedback',
    })
  for (const g of db.growth_contributions)
    items.push({
      id: g.id, table: 'growth_contributions', role: 'growth', date: g.contributed_on, kind: optLabel(GROWTH_CATEGORY, g.category),
      title: g.title, meta: optLabel(GROWTH_STATUS, g.status), href: '/growth',
    })
  for (const s of db.originals_sessions)
    if (s.status !== 'cancelled')
      items.push({
        id: s.id, table: 'originals_sessions', role: 'orig', date: s.session_date, kind: `Originals session · ${optLabel(SESSION_STATUS, s.status)}`,
        title: s.title, meta: [s.subject, s.topic].filter(Boolean).join(' · '), href: '/originals',
      })
  for (const r of db.reels)
    items.push({
      id: r.id, table: 'reels', role: r.member_id ? 'amb' : 'orig', date: r.posted_on, kind: r.member_id ? 'Reel posted' : 'Originals reel',
      title: r.title,
      meta: [r.member_id ? ambName.get(r.member_id) : sessionTitle.get(r.session_id ?? '') ?? 'MedFlicks', r.views != null ? `${num(r.views)} views` : null].filter(Boolean).join(' · '),
      href: r.member_id ? '/influencers' : '/originals',
    })
  for (const g of db.originals_guests)
    items.push({
      id: g.id, table: 'originals_guests', role: 'orig', date: dayOf(g.created_at), kind: 'Guest coordinated',
      title: g.name, meta: `for “${sessionTitle.get(g.session_id) ?? 'session'}”`, href: '/originals',
    })

  return items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
}

export function nameMap(ambassadors: Ambassador[]) {
  return new Map(ambassadors.map((a) => [a.id, a.full_name]))
}

// ---------------------------------------------------------------------------
// Metrics per role for a date range
// ---------------------------------------------------------------------------
const sum = (xs: Array<number | null | undefined>) => xs.reduce<number>((t, x) => t + Number(x ?? 0), 0)

export function ambassadorMetrics(db: Db, r: Range) {
  const acts = db.ambassador_activities.filter((x) => inRange(x.activity_date, r))
  const sales = db.ambassador_sales.filter((x) => inRange(x.sale_date, r))
  return {
    total: db.ambassadors.length,
    influencers: db.ambassadors.filter((a) => isInfluencer(a.kind)).length,
    active: db.ambassadors.filter((a) => a.status === 'active').length,
    pipeline: db.ambassadors.filter((a) => ['prospect', 'contacted', 'onboarding'].includes(a.status)).length,
    added: db.ambassadors.filter((a) => inRange(dayOf(a.created_at), r)).length,
    onboarded: db.ambassadors.filter((a) => inRange(a.joined_on, r)).length,
    works: acts.length,
    reach: sum(acts.map((a) => a.students_reached)),
    salesCount: sales.length,
    units: sum(sales.map((s) => s.quantity)),
    revenue: sum(sales.map((s) => s.amount)),
    updates: db.ambassador_updates.filter((u) => inRange(u.sent_on, r)).length,
    feedback: db.feedback.filter((f) => inRange(f.received_on, r)).length,
  }
}

export function growthMetrics(db: Db, r: Range) {
  const items = db.growth_contributions.filter((g) => inRange(g.contributed_on, r))
  const decided = items.filter((g) => ['accepted', 'implemented', 'declined'].includes(g.status))
  const accepted = items.filter((g) => g.status === 'accepted' || g.status === 'implemented').length
  return {
    total: items.length,
    accepted,
    implemented: items.filter((g) => g.status === 'implemented').length,
    creatorFeedback: items.filter((g) => g.category === 'creator_feedback').length,
    acceptanceRate: decided.length ? Math.round((accepted / decided.length) * 100) : null,
    byCategory: GROWTH_CATEGORY.map((c) => ({ ...c, count: items.filter((g) => g.category === c.value).length })),
  }
}

export function originalsMetrics(db: Db, r: Range) {
  const inPeriod = db.originals_sessions.filter((s) => inRange(s.session_date, r))
  const held = inPeriod.filter((s) => s.status === 'held' || s.status === 'published')
  const heldIds = new Set(inPeriod.map((s) => s.id))
  const today = todayIso()
  const allHeld = db.originals_sessions
    .filter((s) => (s.status === 'held' || s.status === 'published') && s.session_date <= today)
    .sort((a, b) => (a.session_date < b.session_date ? 1 : -1))
  const upcoming = db.originals_sessions
    .filter((s) => (s.status === 'planning' || s.status === 'scheduled') && s.session_date >= today)
    .sort((a, b) => (a.session_date < b.session_date ? -1 : 1))
  const lastHeld = allHeld[0] ?? null
  return {
    held: held.length,
    planned: inPeriod.filter((s) => s.status === 'planning' || s.status === 'scheduled').length,
    guests: db.originals_guests.filter((g) => heldIds.has(g.session_id) && (g.status === 'confirmed' || g.status === 'appeared')).length,
    guestsAdded: db.originals_guests.filter((g) => inRange(dayOf(g.created_at), r)).length,
    views: held.some((s) => s.views != null) ? sum(held.map((s) => s.views)) : null,
    leads: sum(held.map((s) => s.new_leads)),
    ambassadorsEngaged: sum(held.map((s) => s.ambassadors_engaged)),
    lastHeld,
    nextScheduled: upcoming[0] ?? null,
    nextDue: lastHeld ? addDaysIso(lastHeld.session_date, 14) : null,
  }
}

export function perAmbassador(db: Db, r: Range = { start: null, end: null }) {
  const map = new Map<string, { works: number; reach: number; sales: number; units: number; revenue: number; lastWork: string | null }>()
  const get = (id: string) => {
    let v = map.get(id)
    if (!v) map.set(id, (v = { works: 0, reach: 0, sales: 0, units: 0, revenue: 0, lastWork: null }))
    return v
  }
  for (const a of db.ambassador_activities) {
    if (!inRange(a.activity_date, r)) continue
    const v = get(a.ambassador_id)
    v.works++
    v.reach += a.students_reached ?? 0
    if (!v.lastWork || a.activity_date > v.lastWork) v.lastWork = a.activity_date
  }
  for (const s of db.ambassador_sales) {
    if (!inRange(s.sale_date, r)) continue
    const v = get(s.ambassador_id)
    v.sales++
    v.units += s.quantity
    v.revenue += Number(s.amount)
  }
  return (id: string) => map.get(id) ?? { works: 0, reach: 0, sales: 0, units: 0, revenue: 0, lastWork: null }
}

export function reelMetrics(db: Db, r: Range) {
  const list = db.reels.filter((x) => inRange(x.posted_on, r))
  const byMembers = list.filter((x) => x.member_id)
  const fromSessions = list.filter((x) => !x.member_id)
  return {
    total: list.length,
    byMembers: byMembers.length,
    fromSessions: fromSessions.length,
    memberViews: sum(byMembers.map((x) => x.views)),
    sessionViews: sum(fromSessions.map((x) => x.views)),
    creators: new Set(byMembers.map((x) => x.member_id)).size,
  }
}

export function perMemberReels(db: Db, r: Range = { start: null, end: null }) {
  const map = new Map<string, { reels: number; views: number; last: string | null }>()
  for (const x of db.reels) {
    if (!x.member_id || !inRange(x.posted_on, r)) continue
    const v = map.get(x.member_id) ?? { reels: 0, views: 0, last: null }
    v.reels++
    v.views += x.views ?? 0
    if (!v.last || x.posted_on > v.last) v.last = x.posted_on
    map.set(x.member_id, v)
  }
  return (id: string) => map.get(id) ?? { reels: 0, views: 0, last: null }
}

/** People who joined / were added in a range, grouped by country (largest first). */
export function joinedByCountry(db: Db, r: Range) {
  const m = new Map<string, number>()
  for (const a of db.ambassadors) if (inRange(dayOf(a.created_at), r)) m.set(a.country, (m.get(a.country) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
