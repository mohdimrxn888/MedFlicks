import { Star } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/backend'
import type { Opt } from '../lib/options'
import { Modal } from './Modal'
import { Button, DeleteButton, cx } from './ui'

export type FieldType = 'text' | 'textarea' | 'select' | 'date' | 'number' | 'tel' | 'email' | 'url' | 'checkbox' | 'rating'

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
  const set = (name: string, v: string | boolean) => setValues((s) => ({ ...s, [name]: v }))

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
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 px-5 py-5 sm:grid-cols-2">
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
                  <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted">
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
                  ) : type === 'rating' ? (
                    <div className="flex h-[38px] items-center gap-1">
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
      <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-line bg-panel px-5 py-3.5">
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
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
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
