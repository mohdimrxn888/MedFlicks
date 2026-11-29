import { supabase } from './supabase'
import { emptyDb, TABLES, type Db, type Row, type TableName } from './types'

export interface Backend {
  loadAll(): Promise<Db>
  insert<K extends TableName>(table: K, row: Partial<Row<K>>): Promise<Row<K>>
  update<K extends TableName>(table: K, id: string, patch: Partial<Row<K>>): Promise<Row<K>>
  remove(table: TableName, id: string): Promise<void>
}

interface PgError {
  message: string
  code?: string
}

export function friendlyError(e: unknown): string {
  const err = e as PgError
  if (!err?.message) return 'Something went wrong. Please try again.'
  if (err.code === '42501' || err.code === 'PGRST116' || /row-level security/i.test(err.message))
    return 'You do not have permission to make this change.'
  if (err.code === '23505') return 'That value already exists (for example, a referral code used by another ambassador).'
  if (err.code === '42P01' || /does not exist/i.test(err.message))
    return 'The database tables are missing — the migration in supabase/migrations has not been applied yet.'
  if (/failed to fetch/i.test(err.message)) return 'Network error — check your connection.'
  return err.message
}

const PAGE = 1000

const supabaseBackend: Backend = {
  async loadAll() {
    const sb = supabase!
    const db = emptyDb()
    await Promise.all(
      TABLES.map(async (t) => {
        const rows: unknown[] = []
        for (let from = 0; ; from += PAGE) {
          const { data, error } = await sb
            .from(t)
            .select('*')
            .order('created_at', { ascending: false })
            .range(from, from + PAGE - 1)
          if (error) throw error
          rows.push(...(data ?? []))
          if (!data || data.length < PAGE) break
        }
        ;(db as Record<TableName, unknown[]>)[t] = rows
      }),
    )
    return db
  },
  async insert(table, row) {
    const { data, error } = await supabase!.from(table).insert(row as never).select().single()
    if (error) throw error
    return data
  },
  async update(table, id, patch) {
    const { data, error } = await supabase!.from(table).update(patch as never).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async remove(table, id) {
    const { error, count } = await supabase!.from(table).delete({ count: 'exact' }).eq('id', id)
    if (error) throw error
    if (count === 0) throw { message: 'not permitted', code: '42501' }
  },
}

// ---------------------------------------------------------------------------
// Demo backend (dev only): keeps everything in localStorage.
// ---------------------------------------------------------------------------
const DEMO_KEY = 'medflicks-tracker-demo-db'

function createDemoBackend(seed: () => Db): Backend {
  const read = (): Db => {
    const raw = localStorage.getItem(DEMO_KEY)
    if (raw) return { ...emptyDb(), ...JSON.parse(raw) }
    const db = seed()
    localStorage.setItem(DEMO_KEY, JSON.stringify(db))
    return db
  }
  const write = (db: Db) => localStorage.setItem(DEMO_KEY, JSON.stringify(db))
  const delay = () => new Promise((r) => setTimeout(r, 120))

  return {
    async loadAll() {
      await delay()
      return read()
    },
    async insert(table, row) {
      await delay()
      const db = read()
      const now = new Date().toISOString()
      const full = { id: crypto.randomUUID(), created_at: now, updated_at: now, ...row } as Row<typeof table>
      ;(db[table] as unknown[]).unshift(full)
      write(db)
      return full
    },
    async update(table, id, patch) {
      await delay()
      const db = read()
      const list = db[table] as Array<{ id: string }>
      const i = list.findIndex((r) => r.id === id)
      if (i < 0) throw { message: 'Not found' }
      list[i] = { ...list[i], ...patch, updated_at: new Date().toISOString() }
      write(db)
      return list[i] as Row<typeof table>
    },
    async remove(table, id) {
      await delay()
      const db = read()
      ;(db as Record<TableName, Array<{ id: string }>>)[table] = (db[table] as Array<{ id: string }>).filter(
        (r) => r.id !== id,
      )
      // mimic ON DELETE CASCADE / SET NULL
      if (table === 'ambassadors') {
        db.ambassador_activities = db.ambassador_activities.filter((r) => r.ambassador_id !== id)
        db.ambassador_sales = db.ambassador_sales.filter((r) => r.ambassador_id !== id)
        db.feedback = db.feedback.map((f) => (f.ambassador_id === id ? { ...f, ambassador_id: null } : f))
      }
      if (table === 'originals_sessions') db.originals_guests = db.originals_guests.filter((g) => g.session_id !== id)
      write(db)
    },
  }
}

export async function getBackend(demo: boolean): Promise<Backend> {
  if (!demo) return supabaseBackend
  const { demoSeed } = await import('./demo')
  return createDemoBackend(demoSeed)
}

export const resetDemo = () => localStorage.removeItem(DEMO_KEY)
