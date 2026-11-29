import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { friendlyError, getBackend, type Backend, type MyDetails } from '../lib/backend'
import { isDemo } from '../lib/supabase'
import { emptyDb, type Ambassador, type Db, type Row, type TableName } from '../lib/types'
import { useAuth } from './auth'

interface DataCtx {
  db: Db
  loading: boolean
  error: string | null
  lastLoaded: Date | null
  reload: () => Promise<void>
  create: <K extends TableName>(table: K, row: Partial<Row<K>>) => Promise<Row<K>>
  update: <K extends TableName>(table: K, id: string, patch: Partial<Row<K>>) => Promise<Row<K>>
  remove: (table: TableName, id: string) => Promise<void>
  saveMyDetails: (d: MyDetails) => Promise<Ambassador>
  backend: () => Promise<Backend>
}

const Ctx = createContext<DataCtx | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const { isStaff, isAmbassador, user } = useAuth()
  const canLoad = isStaff || isAmbassador
  const [db, setDb] = useState<Db>(emptyDb)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null)
  const backendRef = useRef<Backend | null>(null)

  const backend = useCallback(async () => {
    if (!backendRef.current) backendRef.current = await getBackend(isDemo)
    return backendRef.current
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const b = await backend()
      setDb(await b.loadAll())
      setError(null)
      setLastLoaded(new Date())
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setLoading(false)
    }
  }, [backend])

  useEffect(() => {
    if (canLoad) reload()
    else setDb(emptyDb())
  }, [canLoad, user?.id, reload])

  // Refresh when the tab regains focus (so the team sees fresh numbers).
  useEffect(() => {
    if (!canLoad) return
    const onFocus = () => {
      if (document.visibilityState === 'visible' && lastLoaded && Date.now() - lastLoaded.getTime() > 60_000) reload()
    }
    document.addEventListener('visibilitychange', onFocus)
    return () => document.removeEventListener('visibilitychange', onFocus)
  }, [canLoad, lastLoaded, reload])

  const create = useCallback(
    async <K extends TableName>(table: K, row: Partial<Row<K>>) => {
      const created = await (await backend()).insert(table, row)
      setDb((prev) => ({ ...prev, [table]: [created, ...prev[table]] }) as Db)
      return created
    },
    [backend],
  )

  const update = useCallback(
    async <K extends TableName>(table: K, id: string, patch: Partial<Row<K>>) => {
      const updated = await (await backend()).update(table, id, patch)
      setDb((prev) => ({ ...prev, [table]: (prev[table] as Array<{ id: string }>).map((r) => (r.id === id ? updated : r)) }) as Db)
      return updated
    },
    [backend],
  )

  const remove = useCallback(
    async (table: TableName, id: string) => {
      await (await backend()).remove(table, id)
      if (table === 'ambassadors' || table === 'originals_sessions') {
        await reload() // child rows were cascaded server-side
      } else {
        setDb((prev) => ({ ...prev, [table]: (prev[table] as Array<{ id: string }>).filter((r) => r.id !== id) }) as Db)
      }
    },
    [backend, reload],
  )

  const saveMyDetails = useCallback(
    async (d: MyDetails) => {
      const saved = await (await backend()).saveMyDetails(d)
      setDb((prev) => ({
        ...prev,
        ambassadors: prev.ambassadors.some((a) => a.id === saved.id) ? prev.ambassadors.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev.ambassadors],
      }))
      return saved
    },
    [backend],
  )

  const value = useMemo(
    () => ({ db, loading, error, lastLoaded, reload, create, update, remove, saveMyDetails, backend }),
    [db, loading, error, lastLoaded, reload, create, update, remove, saveMyDetails, backend],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData outside DataProvider')
  return v
}
