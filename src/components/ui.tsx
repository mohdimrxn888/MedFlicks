import { ArrowDownRight, ArrowUpRight, LoaderCircle, Minus, Star, Trash, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Tone } from '../lib/options'
import type { JobRole } from '../lib/roles'

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ')
export { cx }

// ---- Button -----------------------------------------------------------------
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hi active:bg-brand-lo shadow-sm shadow-brand/20',
  secondary: 'border border-line-strong bg-raised text-fg hover:bg-hover',
  ghost: 'text-muted hover:bg-raised hover:text-fg',
  danger: 'border border-bad/40 bg-bad/10 text-bad-text hover:bg-bad/20',
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md'
  icon?: LucideIcon
  loading?: boolean
}

export function Button({ variant = 'secondary', size = 'md', icon: Icon, loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-hi/60 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-9 px-3 text-[13px] sm:h-8 sm:px-2.5 sm:text-xs' : 'h-11 px-4 text-[15px] sm:h-9 sm:px-3.5 sm:text-sm',
        VARIANT[variant],
        className,
      )}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon ? <Icon className={size === 'sm' ? 'size-4 sm:size-3.5' : 'size-[18px] sm:size-4'} /> : null}
      {children}
    </button>
  )
}

// ---- Badge ------------------------------------------------------------------
const TONE: Record<Tone, string> = {
  neutral: 'bg-tint/[0.06] text-muted ring-tint/10',
  info: 'bg-info/10 text-info ring-info/25',
  good: 'bg-good/10 text-good-text ring-good/25',
  warn: 'bg-warn/10 text-warn ring-warn/25',
  bad: 'bg-bad/10 text-bad-text ring-bad/25',
  brand: 'bg-violet/12 text-violet-text ring-violet/30',
}

export function Badge({ tone = 'neutral', dot, children, className }: { tone?: Tone; dot?: string; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset', TONE[tone], className)}>
      {dot && <span className="size-1.5 rounded-full" style={{ background: dot }} aria-hidden />}
      {children}
    </span>
  )
}

// ---- Card -------------------------------------------------------------------
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-line bg-panel', className)}>{children}</div>
}

export function CardHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-fg sm:text-sm">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

// ---- Stat tile --------------------------------------------------------------
export function Stat({
  label,
  value,
  delta,
  prevLabel,
  hint,
}: {
  label: string
  value: ReactNode
  delta?: number | null
  prevLabel?: string
  hint?: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-panel px-4 py-3.5">
      <div className="truncate text-xs text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-fg">{value}</div>
      {delta != null ? (
        <div className="mt-1 flex items-center gap-1 text-xs">
          <DeltaIcon delta={delta} />
          <span className={delta > 0 ? 'text-good-text' : delta < 0 ? 'text-bad-text' : 'text-faint'}>
            {delta > 0 ? `+${delta}` : delta === 0 ? 'No change' : delta}
          </span>
          {prevLabel && delta !== 0 && <span className="text-faint">vs {prevLabel}</span>}
        </div>
      ) : hint ? (
        <div className="mt-1 truncate text-xs text-faint">{hint}</div>
      ) : null}
    </div>
  )
}

function DeltaIcon({ delta }: { delta: number }) {
  if (delta > 0) return <ArrowUpRight className="size-3.5 text-good-text" aria-label="up" />
  if (delta < 0) return <ArrowDownRight className="size-3.5 text-bad-text" aria-label="down" />
  return <Minus className="size-3.5 text-faint" aria-label="no change" />
}

// ---- Page header ------------------------------------------------------------
export function PageHeader({ role, title, subtitle, right }: { role?: JobRole; title: string; subtitle?: ReactNode; right?: ReactNode }) {
  const Icon = role?.icon
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:mb-6">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div
            className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl"
            style={{ background: `color-mix(in srgb, ${role.color} 16%, transparent)`, color: role.color }}
          >
            <Icon className="size-5" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-[22px] leading-tight font-semibold tracking-tight text-fg sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-muted sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{right}</div>}
    </div>
  )
}

// ---- Tabs -------------------------------------------------------------------
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ value: T; label: string; count?: number }>
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="no-scrollbar -mx-4 mb-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:-mx-1 sm:px-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={t.value === value}
          onClick={() => onChange(t.value)}
          className={cx(
            'flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:py-1.5',
            t.value === value ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-muted hover:bg-panel hover:text-fg',
          )}
        >
          {t.label}
          {t.count != null && (
            <span className={cx('rounded-full px-1.5 text-[11px] tabular', t.value === value ? 'bg-brand/15 text-brand-text' : 'bg-tint/5 text-faint')}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

// ---- Filter chips -----------------------------------------------------------
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string; count?: number }>
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={cx(
            'shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-2.5 sm:py-1 sm:text-xs',
            o.value === value ? 'border-brand/60 bg-brand/15 text-fg' : 'border-line-strong text-muted hover:border-faint hover:text-fg',
          )}
        >
          {o.label}
          {o.count != null && <span className="ml-1 text-faint tabular">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

// ---- Misc -------------------------------------------------------------------
export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="grid size-11 place-items-center rounded-xl bg-raised text-faint">
        <Icon className="size-5" />
      </div>
      <p className="mt-3 text-sm font-medium text-fg">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
      <LoaderCircle className="size-4 animate-spin" /> {label}
    </div>
  )
}

export function Stars({ value }: { value: number | null }) {
  if (!value) return <span className="text-faint">—</span>
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cx('size-3.5', i <= value ? 'fill-warn text-warn' : 'text-line-strong')} />
      ))}
    </span>
  )
}

export function RoleDot({ color, className }: { color: string; className?: string }) {
  return <span className={cx('inline-block size-2 shrink-0 rounded-full', className)} style={{ background: color }} aria-hidden />
}

/** Two-step delete: first click arms, second click confirms. */
export function DeleteButton({ onConfirm, label = 'Delete', size = 'sm' }: { onConfirm: () => Promise<void> | void; label?: string; size?: 'sm' | 'md' }) {
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3500)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <Button
      type="button"
      size={size}
      variant={armed ? 'danger' : 'ghost'}
      icon={Trash}
      loading={busy}
      onClick={async () => {
        if (!armed) return setArmed(true)
        setBusy(true)
        try {
          await onConfirm()
        } finally {
          setBusy(false)
          setArmed(false)
        }
      }}
    >
      {armed ? 'Click again to confirm' : label}
    </Button>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-0.5 truncate text-sm text-fg">{children}</dd>
    </div>
  )
}
