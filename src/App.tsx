import { lazy, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { AuthProvider, useAuth } from './context/auth'
import { DataProvider } from './context/data'
import { PeriodProvider } from './context/period'
import { ToastProvider } from './context/toast'
import { isMisconfigured } from './lib/supabase'
import { Misconfigured, PendingApproval, SetupIncomplete } from './pages/AccessScreens'
import { FullScreenLoader, Login, ResetPassword } from './pages/Login'

// each page downloads only when it's first opened — the sign-in / join screen loads fast on mobile data
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(() => load().then((m) => ({ default: m[name] })))
}
const AmbassadorDetail = page(() => import('./pages/AmbassadorDetail'), 'AmbassadorDetail')
const Ambassadors = page(() => import('./pages/Ambassadors'), 'Ambassadors')
const Discussion = page(() => import('./pages/Discussion'), 'Discussion')
const Growth = page(() => import('./pages/Growth'), 'Growth')
const Influencers = page(() => import('./pages/Influencers'), 'Influencers')
const MyHome = page(() => import('./pages/MyHome'), 'MyHome')
const Originals = page(() => import('./pages/Originals'), 'Originals')
const Overview = page(() => import('./pages/Overview'), 'Overview')
const Report = page(() => import('./pages/Report'), 'Report')
const Team = page(() => import('./pages/Team'), 'Team')

function Gate() {
  const { ready, user, profile, recovery } = useAuth()
  if (!ready) return <FullScreenLoader />
  if (recovery) return <ResetPassword />
  if (!user) return <Login />
  if (profile === undefined) return <FullScreenLoader />
  if (profile === null) return <SetupIncomplete />
  if (profile.role === 'pending') return <PendingApproval />

  const member = profile.role === 'ambassador'
  return (
    <DataProvider>
      <PeriodProvider>
        <Routes>
          <Route element={<Layout />}>
            {member ? (
              <>
                <Route index element={<MyHome />} />
                <Route path="originals" element={<Originals />} />
                <Route path="discussion" element={<Discussion />} />
              </>
            ) : (
              <>
                <Route index element={<Overview />} />
                <Route path="ambassadors" element={<Ambassadors />} />
                <Route path="ambassadors/:id" element={<AmbassadorDetail />} />
                <Route path="influencers" element={<Influencers />} />
                <Route path="growth" element={<Growth />} />
                <Route path="originals" element={<Originals />} />
                <Route path="discussion" element={<Discussion />} />
                <Route path="report" element={<Report />} />
                <Route path="team" element={<Team />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </PeriodProvider>
    </DataProvider>
  )
}

export default function App() {
  if (isMisconfigured) return <Misconfigured />
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
