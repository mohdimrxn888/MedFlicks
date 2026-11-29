import { Check, ChevronDown, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { COUNTRIES, countryName } from '../lib/countries'
import { usePhone } from '../lib/useMedia'
import { Flag } from './Flag'
import { Sheet } from './Sheet'
import { cx } from './ui'

/** Country dropdown with flags (a native <select> can't show images). On phones it opens as a bottom sheet. */
export function CountryPicker({
  value,
  onChange,
  id,
  required,
  placeholder = 'Select country',
  allowAll,
  counts,
}: {
  value: string
  onChange: (code: string) => void
  id?: string
  required?: boolean
  placeholder?: string
  /** adds an "All countries" option with value '' (for filters) */
  allowAll?: boolean
  /** optional counts per country code, shown on the right (filters) */
  counts?: Record<string, number>
}) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()

  const options = useMemo(() => {
    const n = q.trim().toLowerCase()
    const list = COUNTRIES.filter((c) => !n || c.name.toLowerCase().includes(n))
    const all = allowAll && !n ? [{ code: '', name: 'All countries' }] : []
    return [...all, ...list.map((c) => ({ code: c.code, name: c.name }))]
  }, [q, allowAll])

  useEffect(() => {
    if (!open || phone) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, phone])

  useEffect(() => setActive(0), [q, open])

  const close = () => {
    setOpen(false)
    setQ('')
  }
  const pick = (code: string) => {
    onChange(code)
    close()
  }

  const search = (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
      <input
        autoFocus={!phone}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Search country"
        className={cx('field pl-9', !phone && 'h-8')}
        placeholder="Search country…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, options.length - 1)))
          if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
          if (e.key === 'Enter') (e.preventDefault(), options[active] && pick(options[active].code))
          if (e.key === 'Escape') close()
        }}
      />
    </div>
  )

  const list = (
    <ul id={listId} role="listbox" className={cx(!phone && 'scrollbar-thin max-h-64 overflow-y-auto p-1')}>
      {options.map((o, i) => (
        <li key={o.code || 'all'} role="option" aria-selected={o.code === value}>
          <button
            type="button"
            onMouseEnter={() => !phone && setActive(i)}
            onClick={() => pick(o.code)}
            className={cx(
              'flex w-full cursor-pointer items-center text-left text-fg',
              phone ? 'min-h-12 gap-3 rounded-xl px-3 py-2.5 text-[15px] active:bg-raised' : 'gap-2.5 rounded-lg px-2.5 py-2 text-sm',
              !phone && i === active && 'bg-hover',
              phone && o.code === value && 'bg-raised font-medium',
            )}
          >
            {o.code ? <Flag code={o.code} className={phone ? 'h-[18px] w-[27px]' : undefined} /> : <span className={phone ? 'w-[27px]' : 'w-[21px]'} />}
            <span className="flex-1 truncate">{o.name}</span>
            {counts && o.code && <span className="text-xs text-faint tabular">{counts[o.code] ?? 0}</span>}
            {o.code === value && <Check className="size-4 text-brand-text" />}
          </button>
        </li>
      ))}
      {!options.length && <li className="px-3 py-3 text-sm text-muted">No match</li>}
    </ul>
  )

  return (
    <div className="relative" ref={ref}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className={cx('field flex items-center gap-2 text-left', allowAll && 'sm:h-9')}
      >
        {value ? (
          <>
            <Flag code={value} />
            <span className="min-w-0 flex-1 truncate">{countryName(value)}</span>
          </>
        ) : (
          <span className="flex-1 truncate text-faint">{allowAll ? 'All countries' : placeholder}</span>
        )}
        <ChevronDown className="size-4 shrink-0 text-muted" />
      </button>
      {/* keeps native form validation working */}
      {required && <input tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0" value={value} required onChange={() => {}} />}

      {phone ? (
        <Sheet open={open} onClose={close} title="Country of study">
          <div className="sticky top-0 z-10 bg-panel px-1 pb-2">{search}</div>
          {list}
        </Sheet>
      ) : (
        open && (
          <div className="absolute z-[60] mt-1 w-full min-w-[15rem] overflow-hidden rounded-xl border border-line-strong bg-panel shadow-2xl shadow-black/30">
            <div className="border-b border-line p-2">{search}</div>
            {list}
          </div>
        )
      )}
    </div>
  )
}
