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
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <div className="flex rounded-lg border border-line-strong bg-panel p-0.5" role="radiogroup" aria-label="Period">
        {MODES.map((m) => (
          <button
            key={m.value}
            role="radio"
            aria-checked={period.mode === m.value}
            onClick={() => setMode(m.value)}
            className={cx(
              'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
              period.mode === m.value ? 'bg-brand text-white' : 'text-muted hover:text-fg',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      {period.mode !== 'all' && (
        <div className="flex items-center rounded-lg border border-line-strong bg-panel">
          <button onClick={() => shift(-1)} className="cursor-pointer rounded-l-lg p-1.5 text-muted hover:bg-raised hover:text-fg" aria-label={`Previous ${period.mode}`}>
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[9.5rem] px-1 text-center text-xs font-medium text-fg tabular">{period.label}</span>
          <button onClick={() => shift(1)} className="cursor-pointer rounded-r-lg p-1.5 text-muted hover:bg-raised hover:text-fg" aria-label={`Next ${period.mode}`}>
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
