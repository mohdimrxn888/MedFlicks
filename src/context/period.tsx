import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { getPeriod, shiftAnchor, type Period, type PeriodMode } from '../lib/dates'

interface PeriodCtx {
  period: Period
  anchor: Date
  setMode: (m: PeriodMode) => void
  shift: (dir: 1 | -1) => void
  reset: () => void
}

const Ctx = createContext<PeriodCtx | null>(null)
const KEY = 'medflicks-tracker-period'

export function PeriodProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<PeriodMode>(() => {
    const m = sessionStorage.getItem(KEY)
    return m === 'month' || m === 'all' ? m : 'week'
  })
  const [anchor, setAnchor] = useState(() => new Date())

  const value = useMemo<PeriodCtx>(
    () => ({
      period: getPeriod(mode, anchor),
      anchor,
      setMode: (m) => {
        sessionStorage.setItem(KEY, m)
        setModeState(m)
        setAnchor(new Date())
      },
      shift: (dir) => setAnchor((a) => shiftAnchor(mode, a, dir)),
      reset: () => setAnchor(new Date()),
    }),
    [mode, anchor],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePeriod() {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePeriod outside PeriodProvider')
  return v
}
