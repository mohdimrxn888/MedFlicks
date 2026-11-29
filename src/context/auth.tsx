import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEMO_AUTH_KEY, demoCreateAccount, friendlyError } from '../lib/backend'
import { isDemo, supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

interface SimpleUser {
  id: string
  email: string
}

interface AuthCtx {
  ready: boolean
  user: SimpleUser | null
  /** undefined while loading, null when the account has no profile row */
  profile: Profile | null | undefined
  profileError: string | null
  recovery: boolean
  demo: boolean
  isAdmin: boolean
  /** admin or manager (viewer): sees the whole tracker */
  isStaff: boolean
  /** campus ambassador / influencer account: sees their own space */
  isAmbassador: boolean
  canEdit: boolean
  viewAsTeam: boolean
  setViewAsTeam: (v: boolean) => void
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  finishRecovery: () => void
  demoSignIn: (id: string) => void
  demoSignUp: (email: string, password: string, meta: Record<string, string>) => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

const VIEW_AS_KEY = 'medflicks-tracker-view-as-team'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<SimpleUser | null>(null)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [recovery, setRecovery] = useState(false)
  const [viewAsTeam, setViewAsTeamState] = useState(() => sessionStorage.getItem(VIEW_AS_KEY) === '1')

  // ---- session --------------------------------------------------------------
  useEffect(() => {
    if (isDemo) {
      const id = localStorage.getItem(DEMO_AUTH_KEY)
      if (id) setUser({ id, email: '' })
      setReady(true)
      return
    }
    if (!supabase) {
      setReady(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      setUser(u ? { id: u.id, email: u.email ?? '' } : null)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user
      setUser((prev) => (u ? (prev?.id === u.id ? prev : { id: u.id, email: u.email ?? '' }) : null))
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // ---- profile --------------------------------------------------------------
  const loadProfile = useCallback(async (uid: string) => {
    if (isDemo) {
      const { demoSeed } = await import('../lib/demo')
      const raw = localStorage.getItem('medflicks-tracker-demo-db')
      const profiles: Profile[] = raw ? JSON.parse(raw).profiles : demoSeed().profiles
      const p = profiles.find((x) => x.id === uid) ?? null
      setProfile(p)
      if (p) setUser((u) => (u && !u.email ? { ...u, email: p.email } : u))
      return
    }
    const { data, error } = await supabase!.from('profiles').select('*').eq('id', uid).maybeSingle()
    if (error) {
      setProfileError(friendlyError(error))
      setProfile(null)
    } else {
      setProfileError(null)
      setProfile((data as Profile | null) ?? null)
    }
  }, [])

  useEffect(() => {
    setProfile(undefined)
    if (user) loadProfile(user.id)
  }, [user?.id, loadProfile]) // eslint-disable-line react-hooks/exhaustive-deps

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user.id)
  }, [user, loadProfile])

  const signOut = useCallback(async () => {
    sessionStorage.removeItem(VIEW_AS_KEY)
    setViewAsTeamState(false)
    if (isDemo) {
      localStorage.removeItem(DEMO_AUTH_KEY)
      setUser(null)
      return
    }
    await supabase?.auth.signOut()
    setUser(null)
  }, [])

  const setViewAsTeam = useCallback((v: boolean) => {
    sessionStorage.setItem(VIEW_AS_KEY, v ? '1' : '0')
    setViewAsTeamState(v)
  }, [])

  const demoSignIn = useCallback((id: string) => {
    localStorage.setItem(DEMO_AUTH_KEY, id)
    setUser({ id, email: '' })
  }, [])

  const demoSignUp = useCallback(
    async (email: string, password: string, meta: Record<string, string>) => {
      const id = await demoCreateAccount(email, password, meta)
      demoSignIn(id)
    },
    [demoSignIn],
  )

  const value = useMemo<AuthCtx>(() => {
    const isAdmin = profile?.role === 'admin'
    const isStaff = isAdmin || profile?.role === 'viewer'
    return {
      ready,
      user,
      profile,
      profileError,
      recovery,
      demo: isDemo,
      isAdmin,
      isStaff,
      isAmbassador: profile?.role === 'ambassador',
      canEdit: isAdmin && !viewAsTeam,
      viewAsTeam: isAdmin && viewAsTeam,
      setViewAsTeam,
      signOut,
      refreshProfile,
      finishRecovery: () => setRecovery(false),
      demoSignIn,
      demoSignUp,
    }
  }, [ready, user, profile, profileError, recovery, viewAsTeam, setViewAsTeam, signOut, refreshProfile, demoSignIn, demoSignUp])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}
