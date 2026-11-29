import type { FieldDef } from '../components/RecordForm'
import {
  ACTIVITY_KIND,
  AMBASSADOR_STATUS,
  APPROVAL,
  COURSES,
  ENGAGEMENT,
  FEEDBACK_CATEGORY,
  FEEDBACK_SOURCE,
  GROWTH_CATEGORY,
  GROWTH_STATUS,
  GUEST_STATUS,
  INDIAN_STATES,
  PLATFORM,
  SESSION_STATUS,
  SUBJECTS,
  TARGET_METRIC,
  UPDATE_KIND,
  YEAR_OF_STUDY,
  type Opt,
} from './options'
import type { Ambassador } from './types'

export const ambassadorOptions = (list: Ambassador[]): Opt[] =>
  [...list]
    .sort((a, b) => a.full_name.localeCompare(b.full_name))
    .map((a) => ({ value: a.id, label: `${a.full_name} — ${a.college_name}` }))

export const AMBASSADOR_FIELDS: FieldDef[] = [
  { name: 'full_name', label: 'Full name', required: true },
  { name: 'phone', label: 'WhatsApp / phone number', type: 'tel', placeholder: '98765 43210', help: '10-digit numbers are treated as Indian (+91).' },
  { name: 'college_name', label: 'College', required: true, full: true, placeholder: 'e.g. Government Medical College, Kozhikode' },
  { name: 'college_city', label: 'City' },
  { name: 'college_state', label: 'State', suggestions: INDIAN_STATES },
  { name: 'university', label: 'University', placeholder: 'e.g. KUHS, MUHS, RGUHS' },
  { name: 'course', label: 'Course', suggestions: COURSES },
  { name: 'year_of_study', label: 'Year of study', type: 'select', options: YEAR_OF_STUDY },
  { name: 'status', label: 'Status', type: 'select', options: AMBASSADOR_STATUS, required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'instagram', label: 'Instagram', placeholder: '@handle' },
  { name: 'referral_code', label: 'Referral / coupon code', help: 'Used to attribute sales to this ambassador.' },
  { name: 'joined_on', label: 'Joined as ambassador on', type: 'date' },
  { name: 'last_contacted_on', label: 'Last contacted on', type: 'date' },
  { name: 'engagement', label: 'Engagement', type: 'select', options: ENGAGEMENT },
  { name: 'quality_rating', label: 'Quality rating', type: 'rating' },
  { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Anything useful — availability, strengths, batch size…' },
]

export const activityFields = (amb: Opt[]): FieldDef[] => [
  { name: 'ambassador_id', label: 'Ambassador', type: 'select', options: amb, required: true, full: true },
  { name: 'activity_date', label: 'Date', type: 'date', required: true },
  { name: 'kind', label: 'Type of work', type: 'select', options: ACTIVITY_KIND, required: true },
  { name: 'title', label: 'What was done', required: true, full: true, placeholder: 'e.g. Shared exam-prep offer in 3 batch groups' },
  { name: 'students_reached', label: 'Students reached', type: 'number', min: 0 },
  { name: 'link', label: 'Proof / link', type: 'url', placeholder: 'Drive photo, Instagram post…' },
  { name: 'details', label: 'Details', type: 'textarea' },
]

export const saleFields = (amb: Opt[]): FieldDef[] => [
  { name: 'ambassador_id', label: 'Ambassador', type: 'select', options: amb, required: true, full: true },
  { name: 'sale_date', label: 'Date', type: 'date', required: true },
  { name: 'product', label: 'Product / plan', placeholder: 'e.g. Pharmacology course' },
  { name: 'quantity', label: 'Quantity', type: 'number', min: 1, step: '1', required: true },
  { name: 'amount', label: 'Total amount (₹)', type: 'number', min: 0, required: true },
  { name: 'referral_code', label: 'Referral code used', help: 'Left blank? We fill in the ambassador’s code.' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export const UPDATE_FIELDS: FieldDef[] = [
  { name: 'sent_on', label: 'Sent on', type: 'date', required: true },
  { name: 'kind', label: 'Type', type: 'select', options: UPDATE_KIND, required: true },
  { name: 'title', label: 'Title', required: true, full: true, placeholder: 'e.g. 20% off annual plan till 10 Dec' },
  { name: 'audience', label: 'Sent to', placeholder: 'All ambassadors' },
  { name: 'recipients', label: 'Number of recipients', type: 'number', min: 0, step: '1' },
  { name: 'message', label: 'Message / instructions', type: 'textarea' },
]

export const feedbackFields = (amb: Opt[]): FieldDef[] => [
  { name: 'received_on', label: 'Received on', type: 'date', required: true },
  { name: 'source', label: 'From', type: 'select', options: FEEDBACK_SOURCE, required: true },
  { name: 'ambassador_id', label: 'Via ambassador', type: 'select', options: amb, emptyLabel: '— None —' },
  { name: 'college', label: 'College' },
  { name: 'category', label: 'Category', type: 'select', options: FEEDBACK_CATEGORY, required: true },
  { name: 'summary', label: 'Feedback', type: 'textarea', required: true },
  { name: 'action_taken', label: 'Action taken / insight shared', type: 'textarea' },
  { name: 'shared_with_team', label: 'Shared with the MedFlicks team', type: 'checkbox', full: true },
]

export const GROWTH_FIELDS: FieldDef[] = [
  { name: 'contributed_on', label: 'Date', type: 'date', required: true },
  { name: 'category', label: 'Type', type: 'select', options: GROWTH_CATEGORY, required: true },
  { name: 'title', label: 'Idea / feedback', required: true, full: true },
  { name: 'details', label: 'Details', type: 'textarea', placeholder: 'Explain the hook, format, trend or feedback…' },
  { name: 'platform', label: 'Platform', type: 'select', options: PLATFORM },
  { name: 'target_metric', label: 'Aims to improve', type: 'select', options: TARGET_METRIC },
  { name: 'creator_name', label: 'Creator (if feedback on their content)' },
  { name: 'link', label: 'Reference link', type: 'url', placeholder: 'Reel, audio, example…' },
  { name: 'status', label: 'Status', type: 'select', options: GROWTH_STATUS, required: true },
  { name: 'outcome', label: 'Outcome / result', type: 'textarea', placeholder: 'e.g. Used in 3 reels, saves up 40%' },
]

export const SESSION_FIELDS: FieldDef[] = [
  { name: 'session_date', label: 'Session date', type: 'date', required: true },
  { name: 'title', label: 'Session title', required: true },
  { name: 'subject', label: 'Subject', suggestions: SUBJECTS },
  { name: 'topic', label: 'Topic' },
  { name: 'format', label: 'Format', placeholder: 'e.g. Live panel, Q&A, reaction' },
  { name: 'status', label: 'Status', type: 'select', options: SESSION_STATUS, required: true },
  { name: 'approval', label: 'MedFlicks editorial approval', type: 'select', options: APPROVAL, required: true },
  { name: 'clips', label: 'Topic & clip selection', type: 'textarea', placeholder: 'Which flicks / clips will be used and why' },
  { name: 'recording_link', label: 'Recording link', type: 'url' },
  { name: 'published_link', label: 'Published link', type: 'url' },
  { name: 'views', label: 'Views', type: 'number', min: 0, step: '1' },
  { name: 'ambassadors_engaged', label: 'Ambassadors engaged', type: 'number', min: 0, step: '1' },
  { name: 'new_leads', label: 'New ambassador / contributor leads', type: 'number', min: 0, step: '1' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export const GUEST_FIELDS: FieldDef[] = [
  { name: 'name', label: 'Guest name', required: true },
  { name: 'designation', label: 'Designation', placeholder: 'e.g. Asst. Professor, Pharmacology' },
  { name: 'college', label: 'College / institution' },
  { name: 'status', label: 'Status', type: 'select', options: GUEST_STATUS, required: true },
  { name: 'phone', label: 'WhatsApp / phone', type: 'tel' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]
