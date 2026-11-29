import { supabase } from './supabase'
import { emptyDb, TABLES, type Ambassador, type Db, type MemberKind, type Message, type Profile, type Row, type SignupAs, type TableName } from './types'

export interface MyDetails {
  full_name: string
  phone: string | null
  country: string
  college_name: string
  college_city: string | null
  year_of_study: string | null
  instagram: string | null
  kind: MemberKind
}

export interface Backend {
  loadAll(): Promise<Db>
  insert<K extends TableName>(table: K, row: Partial<Row<K>>): Promise<Row<K>>
  update<K extends TableName>(table: K, id: string, patch: Partial<Row<K>>): Promise<Row<K>>
  remove(table: TableName, id: string): Promise<void>
  /** an ambassador / influencer editing their own record */
  saveMyDetails(d: MyDetails): Promise<Ambassador>
  chat: ChatApi
}

export interface ChatApi {
  /** latest messages, oldest first */
  list(): Promise<Message[]>
  post(channel: string, body: string): Promise<Message>
  remove(id: string): Promise<void>
  subscribe(on: { insert: (m: Message) => void; remove: (id: string) => void }): () => void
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
  if (err.code === '42P01' || err.code === 'PGRST202' || err.code === 'PGRST205' || /does not exist|could not find the (table|function)/i.test(err.message))
    return 'The database is missing the latest update — run the newest SQL file from supabase/migrations in the Supabase SQL Editor.'
  if (/user already registered/i.test(err.message)) return 'An account with this email already exists — sign in instead.'
  if (/failed to fetch/i.test(err.message)) return 'Network error — check your connection.'
  return err.message
}

const PAGE = 1000
const CHAT_LIMIT = 300

const supabaseChat: ChatApi = {
  async list() {
    const { data, error } = await supabase!.from('messages').select('*').order('created_at', { ascending: false }).limit(CHAT_LIMIT)
    if (error) throw error
    return ((data ?? []) as Message[]).reverse()
  },
  async post(channel, body) {
    const { data, error } = await supabase!.from('messages').insert({ channel, body } as never).select().single()
    if (error) throw error
    return data as Message
  },
  async remove(id) {
    const { error, count } = await supabase!.from('messages').delete({ count: 'exact' }).eq('id', id)
    if (error) throw error
    if (count === 0) throw { message: 'not permitted', code: '42501' }
  },
  subscribe(on) {
    const ch = supabase!
      .channel(`messages-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => on.insert(p.new as Message))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => on.remove((p.old as { id: string }).id))
      .subscribe()
    return () => {
      supabase!.removeChannel(ch)
    }
  },
}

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
  async saveMyDetails(d) {
    const { data, error } = await supabase!.rpc('save_my_details' as never, {
      p_full_name: d.full_name,
      p_phone: d.phone,
      p_country: d.country,
      p_college_name: d.college_name,
      p_college_city: d.college_city,
      p_year_of_study: d.year_of_study,
      p_instagram: d.instagram,
      p_kind: d.kind,
    } as never)
    if (error) throw error
    return data as unknown as Ambassador
  },
  chat: supabaseChat,
}

// ---------------------------------------------------------------------------
// Demo backend (dev only): keeps everything in localStorage and imitates the
// database's access rules for whoever is "signed in".
// ---------------------------------------------------------------------------
const DEMO_KEY = 'medflicks-tracker-demo-db'
const DEMO_CHAT_KEY = 'medflicks-tracker-demo-chat'
/** holds the demo user id that is signed in */
export const DEMO_AUTH_KEY = 'medflicks-tracker-demo-user'

function createDemoBackend(seed: () => Db, chatSeed: () => Message[]): Backend {
  const read = (): Db => {
    const raw = localStorage.getItem(DEMO_KEY)
    if (raw) return { ...emptyDb(), ...JSON.parse(raw) }
    const db = seed()
    localStorage.setItem(DEMO_KEY, JSON.stringify(db))
    return db
  }
  const write = (db: Db) => localStorage.setItem(DEMO_KEY, JSON.stringify(db))
  const delay = () => new Promise((r) => setTimeout(r, 120))
  const me = (db: Db) => db.profiles.find((p) => p.id === localStorage.getItem(DEMO_AUTH_KEY))

  /** what the signed-in demo user is allowed to see (mirrors the RLS policies) */
  const scoped = (db: Db): Db => {
    const p = me(db)
    if (!p || p.role === 'pending') return emptyDb()
    if (p.role !== 'ambassador') return db
    const mine = db.ambassadors.find((a) => a.user_id === p.id)
    const mid = mine?.id ?? '__none__'
    return {
      ...emptyDb(),
      profiles: db.profiles.filter((x) => x.id === p.id),
      ambassadors: mine ? [mine] : [],
      ambassador_activities: db.ambassador_activities.filter((x) => x.ambassador_id === mid),
      ambassador_sales: db.ambassador_sales.filter((x) => x.ambassador_id === mid),
      feedback: db.feedback.filter((x) => x.ambassador_id === mid),
      ambassador_updates: db.ambassador_updates,
      originals_sessions: db.originals_sessions,
      reels: db.reels.filter((r) => r.member_id === mid || (r.member_id == null && r.session_id != null)),
    }
  }

  const readChat = (): Message[] => {
    const raw = localStorage.getItem(DEMO_CHAT_KEY)
    if (raw) return JSON.parse(raw)
    const m = chatSeed()
    localStorage.setItem(DEMO_CHAT_KEY, JSON.stringify(m))
    return m
  }
  const writeChat = (m: Message[]) => {
    localStorage.setItem(DEMO_CHAT_KEY, JSON.stringify(m))
    window.dispatchEvent(new Event('demo-chat'))
  }

  return {
    async loadAll() {
      await delay()
      return scoped(read())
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
      ;(db as Record<TableName, Array<{ id: string }>>)[table] = (db[table] as Array<{ id: string }>).filter((r) => r.id !== id)
      // mimic ON DELETE CASCADE / SET NULL
      if (table === 'ambassadors') {
        db.ambassador_activities = db.ambassador_activities.filter((r) => r.ambassador_id !== id)
        db.ambassador_sales = db.ambassador_sales.filter((r) => r.ambassador_id !== id)
        db.reels = db.reels.filter((r) => r.member_id !== id)
        db.feedback = db.feedback.map((f) => (f.ambassador_id === id ? { ...f, ambassador_id: null } : f))
      }
      if (table === 'originals_sessions') {
        db.originals_guests = db.originals_guests.filter((g) => g.session_id !== id)
        db.reels = db.reels.map((r) => (r.session_id === id ? { ...r, session_id: null } : r))
      }
      write(db)
    },
    async saveMyDetails(d) {
      await delay()
      const db = read()
      const p = me(db)
      if (!p || p.role !== 'ambassador') throw { message: 'Only ambassadors can update these details', code: '42501' }
      const now = new Date().toISOString()
      let a = db.ambassadors.find((x) => x.user_id === p.id)
      if (a) Object.assign(a, d, { updated_at: now })
      else {
        a = { ...blankAmbassador(), ...d, id: crypto.randomUUID(), user_id: p.id, email: p.email, status: 'active', joined_on: now.slice(0, 10), created_at: now, updated_at: now }
        db.ambassadors.unshift(a)
      }
      p.full_name = d.full_name
      write(db)
      return a
    },
    chat: {
      async list() {
        await delay()
        return readChat().slice(-CHAT_LIMIT)
      },
      async post(channel, body) {
        const db = read()
        const p = me(db)
        if (!p) throw { message: 'Not signed in' }
        const kind = db.ambassadors.find((a) => a.user_id === p.id)?.kind
        const m: Message = {
          id: crypto.randomUUID(),
          channel,
          body,
          author_id: p.id,
          author_name: p.full_name || p.email.split('@')[0],
          author_role: p.role === 'ambassador' ? (kind ?? 'ambassador') : p.role,
          created_at: new Date().toISOString(),
        }
        writeChat([...readChat(), m])
        return m
      },
      async remove(id) {
        writeChat(readChat().filter((m) => m.id !== id))
      },
      subscribe(on) {
        // same tab: custom event; other tabs: storage event. Re-read and diff.
        let known = new Set(readChat().map((m) => m.id))
        const sync = () => {
          const now = readChat()
          const ids = new Set(now.map((m) => m.id))
          now.filter((m) => !known.has(m.id)).forEach(on.insert)
          ;[...known].filter((id) => !ids.has(id)).forEach(on.remove)
          known = ids
        }
        const onStorage = (e: StorageEvent) => e.key === DEMO_CHAT_KEY && sync()
        window.addEventListener('demo-chat', sync)
        window.addEventListener('storage', onStorage)
        return () => {
          window.removeEventListener('demo-chat', sync)
          window.removeEventListener('storage', onStorage)
        }
      },
    },
  }
}

export function blankAmbassador(): Omit<Ambassador, 'id' | 'full_name' | 'college_name' | 'created_at' | 'updated_at'> {
  return {
    user_id: null, kind: 'ambassador', country: 'IN', phone: null, email: null, instagram: null, college_city: null,
    college_state: null, university: null, course: 'MBBS', year_of_study: null, status: 'active', referral_code: null,
    joined_on: null, last_contacted_on: null, quality_rating: null, engagement: null, notes: null,
  }
}

/** Demo-only sign-up that follows the same rules as the database trigger. */
export async function demoCreateAccount(email: string, password: string, meta: Record<string, string>): Promise<string> {
  void password
  const { demoSeed } = await import('./demo')
  const raw = localStorage.getItem(DEMO_KEY)
  const db: Db = raw ? { ...emptyDb(), ...JSON.parse(raw) } : demoSeed()
  if (db.profiles.some((p) => p.email.toLowerCase() === email.toLowerCase())) throw { message: 'User already registered' }
  const signupAs = meta.signup_as as SignupAs
  const id = `demo-user-${crypto.randomUUID().slice(0, 8)}`
  const now = new Date().toISOString()
  const role: Profile['role'] = !db.profiles.some((p) => p.role === 'admin') ? 'admin' : signupAs === 'admin' ? 'pending' : 'ambassador'
  db.profiles.push({ id, email, full_name: meta.full_name, title: '', role, requested_role: signupAs, created_at: now })
  if (role === 'ambassador')
    db.ambassadors.unshift({
      ...blankAmbassador(),
      id: crypto.randomUUID(), user_id: id, full_name: meta.full_name, email, phone: meta.phone || null, country: meta.country || 'IN',
      college_name: meta.college_name || '—', college_city: meta.college_city || null, year_of_study: meta.year_of_study || null,
      instagram: meta.instagram || null, kind: signupAs as MemberKind, status: 'active', joined_on: now.slice(0, 10), created_at: now, updated_at: now,
    })
  localStorage.setItem(DEMO_KEY, JSON.stringify(db))
  return id
}

export async function getBackend(demo: boolean): Promise<Backend> {
  if (!demo) return supabaseBackend
  const { demoSeed, demoChatSeed } = await import('./demo')
  return createDemoBackend(demoSeed, demoChatSeed)
}

export const resetDemo = () => {
  localStorage.removeItem(DEMO_KEY)
  localStorage.removeItem(DEMO_CHAT_KEY)
}
