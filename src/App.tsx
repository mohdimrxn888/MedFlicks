import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { AuthProvider, useAuth } from './context/auth'
import { DataProvider } from './context/data'
import { PeriodProvider } from './context/period'
import { ToastProvider } from './context/toast'
import { isMisconfigured } from './lib/supabase'
import { Misconfigured, PendingApproval, SetupIncomplete } from './pages/AccessScreens'
import { AmbassadorDetail } from './pages/AmbassadorDetail'
import { Ambassadors } from './pages/Ambassadors'
import { Growth } from './pages/Growth'
import { FullScreenLoader, Login, ResetPassword } from './pages/Login'
import { Originals } from './pages/Originals'
import { Overview } from './pages/Overview'
import { Report } from './pages/Report'
import { Team } from './pages/Team'

function Gate() {
  const { ready, user, profile, recovery } = useAuth()
  if (!ready) return <FullScreenLoader />
  if (recovery) return <ResetPassword />
  if (!user) return <Login />
  if (profile === undefined) return <FullScreenLoader />
  if (profile === null) return <SetupIncomplete />
  if (profile.role === 'pending') return <PendingApproval />

  return (
    <DataProvider>
      <PeriodProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="ambassadors" element={<Ambassadors />} />
            <Route path="ambassadors/:id" element={<AmbassadorDetail />} />
            <Route path="growth" element={<Growth />} />
            <Route path="originals" element={<Originals />} />
            <Route path="report" element={<Report />} />
            <Route path="team" element={<Team />} />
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
