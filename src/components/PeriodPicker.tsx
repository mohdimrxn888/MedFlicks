import { ChevronLeft, ChevronRight } from 'lucide-react'
import { usePeriod } from '../context/period'
import type { PeriodMode } from '../lib/dates'
import { cx } from './ui'

const MODES: Array<{ value: PeriodMode; label: string }> = [
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'all', label: 'All time' },
]

export function PeriodPicker() {
  const { period, setMode, shift, reset } = usePeriod()
  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto print:hidden">
      <div className="flex flex-1 rounded-lg border border-line-strong bg-panel p-0.5 sm:flex-none" role="radiogroup" aria-label="Period">
        {MODES.map((m) => (
          <button
            key={m.value}
            role="radio"
            aria-checked={period.mode === m.value}
            onClick={() => setMode(m.value)}
            className={cx(
              'flex-1 cursor-pointer rounded-md px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors sm:flex-none sm:py-1 sm:text-xs',
              period.mode === m.value ? 'bg-brand text-white' : 'text-muted hover:text-fg',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      {period.mode !== 'all' && (
        <div className="flex flex-1 items-center justify-between rounded-lg border border-line-strong bg-panel sm:flex-none">
          <button onClick={() => shift(-1)} className="cursor-pointer rounded-l-lg p-2.5 text-muted hover:bg-raised hover:text-fg sm:p-1.5" aria-label={`Previous ${period.mode}`}>
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[9.5rem] px-1 text-center text-[13px] font-medium text-fg tabular sm:text-xs">{period.label}</span>
          <button onClick={() => shift(1)} className="cursor-pointer rounded-r-lg p-2.5 text-muted hover:bg-raised hover:text-fg sm:p-1.5" aria-label={`Next ${period.mode}`}>
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
      {!period.isCurrent && (
        <button onClick={reset} className="cursor-pointer text-xs font-medium text-brand-hi hover:underline">
          {period.mode === 'week' ? 'This week' : 'This month'}
        </button>
      )}
    </div>
  )
}
