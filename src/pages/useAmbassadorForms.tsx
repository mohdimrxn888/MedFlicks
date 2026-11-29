import { useState } from 'react'
import { FormModal, type FormData, type FormSpec } from '../components/RecordForm'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import type { MyDetails } from '../lib/backend'
import { todayIso } from '../lib/dates'
import {
  activityFields,
  AMBASSADOR_FIELDS,
  ambassadorOptions,
  feedbackFields,
  MY_DETAILS_FIELDS,
  reelFields,
  saleFields,
  sessionOptions,
  UPDATE_FIELDS,
} from '../lib/forms'
import type { Activity, AmbUpdate, Ambassador, Feedback, Reel, Row, Sale, TableName } from '../lib/types'

/** All add/edit dialogs for ambassadors, influencers and their work — shared across pages. */
export function useAmbassadorForms() {
  const { db, create, update, remove, saveMyDetails } = useData()
  const toast = useToast()
  const [spec, setSpec] = useState<FormSpec | null>(null)
  const ambOpts = ambassadorOptions(db.ambassadors)
  const sessOpts = sessionOptions(db.originals_sessions)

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
      title: a ? `Edit ${a.full_name}` : 'Add ambassador / influencer',
      subtitle: a ? undefined : 'Prospects count too — add them as soon as you reach out. Or send them the Invite link to sign up themselves.',
      fields: AMBASSADOR_FIELDS,
      initial: a ?? { status: 'prospect', course: 'MBBS', kind: 'ambassador', country: 'IN' },
      submitLabel: a ? 'Save changes' : 'Add',
      ...crud('ambassadors', a, a ? a.full_name : 'Person', (d) => ({ ...d, referral_code: typeof d.referral_code === 'string' ? d.referral_code.toUpperCase() : null }), afterDelete),
    })

  /** `self` = the signed-in ambassador logging their own work (no "who" picker). */
  const openActivity = (x?: Activity, ambassadorId?: string, self?: Ambassador) =>
    setSpec({
      title: x ? 'Edit work' : self ? 'Log what you did' : 'Log work',
      subtitle: self ? 'Promotions, campaigns, sessions you ran, students you helped…' : 'Outreach, onboarding, support, promotions, campaigns or reviews.',
      fields: self ? activityFields(ambOpts).filter((f) => f.name !== 'ambassador_id') : activityFields(ambOpts),
      initial: x ?? { activity_date: todayIso(), kind: 'promotion', ambassador_id: ambassadorId ?? '' },
      submitLabel: x ? 'Save changes' : 'Save',
      ...crud('ambassador_activities', x, 'Work', self ? (d) => ({ ...d, ambassador_id: self.id }) : undefined),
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
      title: x ? 'Edit announcement' : 'Post announcement',
      subtitle: 'Offers, campaign briefs and instructions. Ambassadors and influencers see these in their space.',
      fields: UPDATE_FIELDS,
      initial: x ?? {
        sent_on: todayIso(),
        kind: 'update',
        audience: 'All ambassadors',
        recipients: db.ambassadors.filter((a) => a.status === 'active' || a.status === 'onboarding').length || '',
      },
      submitLabel: x ? 'Save changes' : 'Post',
      ...crud('ambassador_updates', x, 'Announcement'),
    })

  /** Reels: by an influencer (memberId), cut from a session (sessionId), or the signed-in influencer (self). */
  const openReel = (x?: Reel, opts: { memberId?: string; sessionId?: string; self?: Ambassador } = {}) =>
    setSpec({
      title: x ? 'Edit reel' : 'Add reel',
      subtitle: opts.self ? 'Add every reel you post so it counts towards your total.' : undefined,
      fields: reelFields(opts.self ? null : ambOpts, sessOpts),
      initial: x ?? { posted_on: todayIso(), platform: 'instagram', member_id: opts.memberId ?? '', session_id: opts.sessionId ?? '' },
      submitLabel: x ? 'Save changes' : 'Add reel',
      ...crud('reels', x, 'Reel', opts.self ? (d) => ({ ...d, member_id: opts.self!.id }) : undefined),
    })

  const openMyDetails = (mine: Ambassador | undefined, onSaved?: () => void) =>
    setSpec({
      title: mine ? 'Edit my details' : 'Complete your details',
      fields: MY_DETAILS_FIELDS,
      initial: mine ?? { kind: 'ambassador' },
      submitLabel: 'Save',
      onSubmit: async (d) => {
        await saveMyDetails(d as unknown as MyDetails)
        toast('Details saved')
        onSaved?.()
      },
    })

  const modal = <FormModal spec={spec} onClose={() => setSpec(null)} />

  return { modal, openAmbassador, openActivity, openSale, openFeedback, openUpdate, openReel, openMyDetails }
}
