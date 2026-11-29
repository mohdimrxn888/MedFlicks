import { Star } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/backend'
import { yearsFor } from '../lib/countries'
import { CountryPicker } from './CountryPicker'
import type { Opt } from '../lib/options'
import { Modal } from './Modal'
import { Button, DeleteButton, cx } from './ui'

export type FieldType = 'text' | 'textarea' | 'select' | 'date' | 'number' | 'tel' | 'email' | 'url' | 'checkbox' | 'rating' | 'country' | 'year'

export interface FieldDef {
  name: string
  label: string
  type?: FieldType
  options?: Opt[]
  required?: boolean
  placeholder?: string
  help?: string
  full?: boolean
  suggestions?: string[]
  min?: number
  step?: string
  emptyLabel?: string
  /** for type 'year': the country field whose MBBS length decides the choices (default 'country') */
  countryField?: string
}

/** Year-of-study choices for a country, keeping a legacy value so editing never wipes it. */
export function yearOptions(country: string, current?: string): Opt[] {
  const list = yearsFor(country)
  if (current && !list.includes(current)) list.push(current)
  return list.map((y) => ({ value: y, label: y }))
}

type Values = Record<string, string | boolean>
export type FormData = Record<string, string | number | boolean | null>

function toValues(fields: FieldDef[], initial: object = {}): Values {
  const v: Values = {}
  for (const f of fields) {
    const raw = (initial as Record<string, unknown>)[f.name]
    v[f.name] = f.type === 'checkbox' ? Boolean(raw) : raw == null ? '' : String(raw)
  }
  return v
}

function toData(fields: FieldDef[], values: Values): FormData {
  const out: FormData = {}
  for (const f of fields) {
    const raw = values[f.name]
    if (f.type === 'checkbox') out[f.name] = Boolean(raw)
    else if (f.type === 'number' || f.type === 'rating') {
      const s = String(raw).trim()
      out[f.name] = s === '' || (f.type === 'rating' && s === '0') ? null : Number(s)
    } else {
      const s = String(raw).trim()
      out[f.name] = s === '' ? null : s
    }
  }
  return out
}

export function RecordForm({
  fields,
  initial,
  submitLabel = 'Save',
  onSubmit,
  onCancel,
  onDelete,
}: {
  fields: FieldDef[]
  initial?: object
  submitLabel?: string
  onSubmit: (data: FormData) => Promise<void>
  onCancel: () => void
  onDelete?: () => Promise<void>
}) {
  const uid = useId()
  const [values, setValues] = useState<Values>(() => toValues(fields, initial))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (name: string, v: string | boolean) =>
    setValues((s) => {
      const next = { ...s, [name]: v }
      // a new country can have fewer years: clear a year that no longer exists
      for (const f of fields)
        if (f.type === 'year' && (f.countryField ?? 'country') === name && !yearsFor(String(v)).includes(String(next[f.name]))) next[f.name] = ''
      return next
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit(toData(fields, values))
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 px-4 py-4 sm:grid-cols-2 sm:px-5 sm:py-5">
        {fields.map((f) => {
          const id = `${uid}-${f.name}`
          const type = f.type ?? 'text'
          const value = values[f.name]
          return (
            <div key={f.name} className={cx('min-w-0', (f.full || type === 'textarea') && 'sm:col-span-2')}>
              {type === 'checkbox' ? (
                <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line-strong bg-raised px-3 py-2.5 text-sm text-fg">
                  <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => set(f.name, e.target.checked)} className="size-4 accent-brand" />
                  {f.label}
                </label>
              ) : (
                <>
                  <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-muted sm:text-xs">
                    {f.label}
                    {f.required && <span className="text-brand-hi"> *</span>}
                  </label>
                  {type === 'textarea' ? (
                    <textarea id={id} className="field min-h-[84px] resize-y" value={String(value)} required={f.required} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />
                  ) : type === 'select' ? (
                    <select id={id} className="field" value={String(value)} required={f.required} onChange={(e) => set(f.name, e.target.value)}>
                      {!f.required || value === '' ? <option value="">{f.emptyLabel ?? '— Select —'}</option> : null}
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : type === 'country' ? (
                    <CountryPicker id={id} value={String(value)} onChange={(c) => set(f.name, c)} required={f.required} />
                  ) : type === 'year' ? (
                    (() => {
                      const country = String(values[f.countryField ?? 'country'] ?? '')
                      return (
                        <select id={id} className="field" value={String(value)} required={f.required} disabled={!country} onChange={(e) => set(f.name, e.target.value)}>
                          <option value="">{country ? '— Select year —' : 'Choose a country first'}</option>
                          {yearOptions(country, String(value) || undefined).map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )
                    })()
                  ) : type === 'rating' ? (
                    <div className="flex h-11 items-center gap-1.5 sm:h-[38px] sm:gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <button
                          type="button"
                          key={i}
                          onClick={() => set(f.name, String(value) === String(i) ? '' : String(i))}
                          className="cursor-pointer rounded p-0.5"
                          aria-label={`${i} star${i > 1 ? 's' : ''}`}
                        >
                          <Star className={cx('size-5', Number(value) >= i ? 'fill-warn text-warn' : 'text-line-strong hover:text-faint')} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <input
                        id={id}
                        className="field"
                        type={type === 'url' ? 'text' : type}
                        inputMode={type === 'url' ? 'url' : undefined}
                        autoComplete={f.name === 'full_name' ? 'name' : type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'off'}
                        autoCapitalize={type === 'email' || type === 'url' || f.name === 'instagram' || f.name === 'referral_code' ? 'none' : undefined}
                        autoCorrect={type === 'email' || type === 'url' || f.name === 'instagram' ? 'off' : undefined}
                        enterKeyHint="next"
                        value={String(value)}
                        required={f.required}
                        placeholder={f.placeholder}
                        min={f.min}
                        step={f.step ?? (type === 'number' ? 'any' : undefined)}
                        list={f.suggestions ? `${id}-list` : undefined}
                        onChange={(e) => set(f.name, e.target.value)}
                      />
                      {f.suggestions && (
                        <datalist id={`${id}-list`}>
                          {f.suggestions.map((s) => (
                            <option key={s} value={s} />
                          ))}
                        </datalist>
                      )}
                    </>
                  )}
                  {f.help && <p className="mt-1 text-[11px] text-faint">{f.help}</p>}
                </>
              )}
            </div>
          )
        })}
      </div>
      {error && <p className="mx-5 mb-4 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad-text">{error}</p>}
      <div className="pb-safe sticky bottom-0 flex items-center justify-between gap-2 border-t border-line bg-panel px-4 py-3 sm:px-5 sm:py-3.5">
        <div>{onDelete && (
            <DeleteButton
              onConfirm={async () => {
                setError(null)
                try {
                  await onDelete()
                } catch (err) {
                  setError(friendlyError(err))
                }
              }}
            />
          )}</div>
        <div className="flex flex-1 justify-end gap-2 sm:flex-none">
          <Button type="button" variant="ghost" onClick={onCancel} className="max-sm:hidden">
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} className="max-sm:flex-1">
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}

export interface FormSpec {
  title: string
  subtitle?: string
  fields: FieldDef[]
  initial?: object
  submitLabel?: string
  onSubmit: (data: FormData) => Promise<void>
  onDelete?: () => Promise<void>
}

/** A modal wrapping RecordForm. Pass `spec = null` to close. */
export function FormModal({ spec, onClose }: { spec: FormSpec | null; onClose: () => void }) {
  return (
    <Modal open={!!spec} title={spec?.title ?? ''} subtitle={spec?.subtitle} onClose={onClose} wide={(spec?.fields.length ?? 0) > 8}>
      {spec && (
        <RecordForm
          key={spec.title + JSON.stringify(spec.initial ?? {})}
          fields={spec.fields}
          initial={spec.initial}
          submitLabel={spec.submitLabel}
          onSubmit={async (d) => {
            await spec.onSubmit(d)
            onClose()
          }}
          onDelete={
            spec.onDelete
              ? async () => {
                  await spec.onDelete!()
                  onClose()
                }
              : undefined
          }
          onCancel={onClose}
        />
      )}
    </Modal>
  )
}
