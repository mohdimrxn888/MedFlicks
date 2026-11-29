import { useState } from 'react'
import { FormModal, type FormData, type FormSpec } from '../components/RecordForm'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import { todayIso } from '../lib/dates'
import { activityFields, AMBASSADOR_FIELDS, ambassadorOptions, feedbackFields, saleFields, UPDATE_FIELDS } from '../lib/forms'
import type { Activity, AmbUpdate, Ambassador, Feedback, Row, Sale, TableName } from '../lib/types'

/** All add/edit dialogs for the ambassador role, shared by the list and detail pages. */
export function useAmbassadorForms() {
  const { db, create, update, remove } = useData()
  const toast = useToast()
  const [spec, setSpec] = useState<FormSpec | null>(null)
  const ambOpts = ambassadorOptions(db.ambassadors)

  function crud<K extends TableName>(table: K, row: { id: string } | undefined, noun: string, transform?: (d: FormData) => FormData, afterDelete?: () => void) {
    return {
      onSubmit: async (raw: FormData) => {
        const d = (transform ? transform(raw) : raw) as Partial<Row<K>>
        if (row) await update(table, row.id, d)
        else await create(table, d)
        toast(row ? `${noun} updated` : `${noun} added`)
      },
      onDelete: row
        ? async () => {
            await remove(table, row.id)
            toast(`${noun} deleted`)
            afterDelete?.()
          }
        : undefined,
    }
  }

  const openAmbassador = (a?: Ambassador, afterDelete?: () => void) =>
    setSpec({
      title: a ? `Edit ${a.full_name}` : 'Add ambassador',
      subtitle: a ? undefined : 'Prospects count too — add them as soon as you reach out.',
      fields: AMBASSADOR_FIELDS,
      initial: a ?? { status: 'prospect', course: 'MBBS' },
      submitLabel: a ? 'Save changes' : 'Add ambassador',
      ...crud('ambassadors', a, 'Ambassador', (d) => ({ ...d, referral_code: typeof d.referral_code === 'string' ? d.referral_code.toUpperCase() : null }), afterDelete),
    })

  const openActivity = (x?: Activity, ambassadorId?: string) =>
    setSpec({
      title: x ? 'Edit work' : 'Log work',
      subtitle: 'Outreach, onboarding, support, promotions, campaigns or reviews.',
      fields: activityFields(ambOpts),
      initial: x ?? { activity_date: todayIso(), kind: 'promotion', ambassador_id: ambassadorId ?? '' },
      submitLabel: x ? 'Save changes' : 'Log work',
      ...crud('ambassador_activities', x, 'Work'),
    })

  const openSale = (x?: Sale, ambassadorId?: string) =>
    setSpec({
      title: x ? 'Edit sale' : 'Record sale',
      fields: saleFields(ambOpts),
      initial: x ?? { sale_date: todayIso(), quantity: 1, ambassador_id: ambassadorId ?? '' },
      submitLabel: x ? 'Save changes' : 'Record sale',
      ...crud('ambassador_sales', x, 'Sale', (d) => ({
        ...d,
        referral_code: d.referral_code || db.ambassadors.find((a) => a.id === d.ambassador_id)?.referral_code || null,
      })),
    })

  const openFeedback = (x?: Feedback, ambassadorId?: string) => {
    const amb = db.ambassadors.find((a) => a.id === ambassadorId)
    setSpec({
      title: x ? 'Edit feedback' : 'Add feedback',
      fields: feedbackFields(ambOpts),
      initial: x ?? { received_on: todayIso(), source: 'ambassador', category: 'product', ambassador_id: ambassadorId ?? '', college: amb?.college_name ?? '' },
      submitLabel: x ? 'Save changes' : 'Add feedback',
      ...crud('feedback', x, 'Feedback'),
    })
  }

  const openUpdate = (x?: AmbUpdate) =>
    setSpec({
      title: x ? 'Edit update' : 'Log update sent',
      subtitle: 'Approved offers, campaign briefs, instructions and general updates.',
      fields: UPDATE_FIELDS,
      initial: x ?? {
        sent_on: todayIso(),
        kind: 'update',
        audience: 'All ambassadors',
        recipients: db.ambassadors.filter((a) => a.status === 'active' || a.status === 'onboarding').length || '',
      },
      submitLabel: x ? 'Save changes' : 'Save',
      ...crud('ambassador_updates', x, 'Update'),
    })

  const modal = <FormModal spec={spec} onClose={() => setSpec(null)} />

  return { modal, openAmbassador, openActivity, openSale, openFeedback, openUpdate }
}
