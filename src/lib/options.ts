export type Tone = 'neutral' | 'info' | 'good' | 'warn' | 'bad' | 'brand'

export interface Opt {
  value: string
  label: string
  tone?: Tone
}

export function optLabel(opts: Opt[], value: string | null | undefined): string {
  if (value == null || value === '') return '—'
  return opts.find((o) => o.value === value)?.label ?? value
}

export function optTone(opts: Opt[], value: string | null | undefined): Tone {
  return opts.find((o) => o.value === value)?.tone ?? 'neutral'
}

// ---- Ambassadors -----------------------------------------------------------
export const AMBASSADOR_STATUS: Opt[] = [
  { value: 'prospect', label: 'Prospect', tone: 'neutral' },
  { value: 'contacted', label: 'Contacted', tone: 'info' },
  { value: 'onboarding', label: 'Onboarding', tone: 'warn' },
  { value: 'active', label: 'Active', tone: 'good' },
  { value: 'inactive', label: 'Inactive', tone: 'neutral' },
  { value: 'dropped', label: 'Dropped', tone: 'bad' },
]

/** Campus ambassador, influencer (content creator) or both. */
export const MEMBER_KIND: Opt[] = [
  { value: 'ambassador', label: 'Campus Ambassador', tone: 'info' },
  { value: 'influencer', label: 'Influencer', tone: 'brand' },
  { value: 'both', label: 'Ambassador + Influencer', tone: 'good' },
]
export const isInfluencer = (kind: string | null | undefined) => kind === 'influencer' || kind === 'both'
export const isCampusAmbassador = (kind: string | null | undefined) => kind === 'ambassador' || kind === 'both'

export const REEL_PLATFORM: Opt[] = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'other', label: 'Other' },
]

/** Discussion topics (stored in messages.channel). */
export const CHAT_CHANNELS: Opt[] = [
  { value: 'general', label: 'General' },
  { value: 'myth', label: 'Myth videos' },
  { value: 'reaction', label: 'Reaction videos' },
  { value: 'idea', label: 'Session ideas' },
]

/** Labels shown next to a chat author / in the team list. */
export const PERSON_ROLE: Record<string, string> = {
  admin: 'Admin',
  viewer: 'Manager',
  ambassador: 'Campus Ambassador',
  influencer: 'Influencer',
  both: 'Ambassador + Influencer',
  pending: 'Waiting for approval',
}

export const COURSES = ['MBBS', 'BDS', 'BAMS', 'BHMS', 'B.Pharm', 'Pharm.D', 'B.Sc Nursing', 'BPT', 'Other']

export const ENGAGEMENT: Opt[] = [
  { value: 'high', label: 'High', tone: 'good' },
  { value: 'medium', label: 'Medium', tone: 'warn' },
  { value: 'low', label: 'Low', tone: 'bad' },
]

export const ACTIVITY_KIND: Opt[] = [
  { value: 'outreach', label: 'Outreach', tone: 'info' },
  { value: 'onboarding', label: 'Onboarding', tone: 'warn' },
  { value: 'support', label: 'Coordination / support', tone: 'neutral' },
  { value: 'promotion', label: 'Grassroots promotion', tone: 'good' },
  { value: 'campaign', label: 'Campaign executed', tone: 'brand' },
  { value: 'review', label: 'Quality review', tone: 'neutral' },
  { value: 'other', label: 'Other', tone: 'neutral' },
]

export const UPDATE_KIND: Opt[] = [
  { value: 'offer', label: 'Approved offer', tone: 'good' },
  { value: 'campaign', label: 'Campaign brief', tone: 'brand' },
  { value: 'instruction', label: 'Instruction', tone: 'info' },
  { value: 'update', label: 'General update', tone: 'neutral' },
]

export const FEEDBACK_SOURCE: Opt[] = [
  { value: 'ambassador', label: 'Ambassador' },
  { value: 'student', label: 'Student' },
  { value: 'other', label: 'Other' },
]

export const FEEDBACK_CATEGORY: Opt[] = [
  { value: 'product', label: 'Product' },
  { value: 'content', label: 'Content' },
  { value: 'pricing', label: 'Pricing / offers' },
  { value: 'app', label: 'App experience' },
  { value: 'campaign', label: 'Campaign' },
  { value: 'other', label: 'Other' },
]

// ---- Content & Growth ------------------------------------------------------
export const GROWTH_CATEGORY: Opt[] = [
  { value: 'hook', label: 'Hook idea' },
  { value: 'format', label: 'Format idea' },
  { value: 'trend', label: 'Trend concept' },
  { value: 'audio', label: 'Trending audio' },
  { value: 'creator_feedback', label: 'Creator feedback' },
  { value: 'automation', label: 'Automation workflow' },
  { value: 'cta', label: 'CTA improvement' },
  { value: 'growth', label: 'Growth suggestion' },
]

export const PLATFORM: Opt[] = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'other', label: 'Other' },
]

export const TARGET_METRIC: Opt[] = [
  { value: 'retention', label: 'Retention' },
  { value: 'shares', label: 'Shares' },
  { value: 'saves', label: 'Saves' },
  { value: 'comments', label: 'Comments' },
  { value: 'traffic', label: 'Qualified traffic' },
  { value: 'conversion', label: 'Conversion' },
]

export const GROWTH_STATUS: Opt[] = [
  { value: 'submitted', label: 'Submitted', tone: 'neutral' },
  { value: 'in_review', label: 'In review', tone: 'info' },
  { value: 'accepted', label: 'Accepted', tone: 'good' },
  { value: 'implemented', label: 'Implemented', tone: 'brand' },
  { value: 'declined', label: 'Declined', tone: 'bad' },
]

// ---- Originals -------------------------------------------------------------
export const SESSION_STATUS: Opt[] = [
  { value: 'planning', label: 'Planning', tone: 'neutral' },
  { value: 'scheduled', label: 'Scheduled', tone: 'info' },
  { value: 'held', label: 'Held', tone: 'good' },
  { value: 'published', label: 'Published', tone: 'brand' },
  { value: 'cancelled', label: 'Cancelled', tone: 'bad' },
]

export const APPROVAL: Opt[] = [
  { value: 'not_submitted', label: 'Not submitted', tone: 'neutral' },
  { value: 'pending', label: 'Awaiting MedFlicks approval', tone: 'warn' },
  { value: 'approved', label: 'Approved by MedFlicks', tone: 'good' },
  { value: 'changes_requested', label: 'Changes requested', tone: 'bad' },
]

export const GUEST_STATUS: Opt[] = [
  { value: 'identified', label: 'Identified', tone: 'neutral' },
  { value: 'invited', label: 'Invited', tone: 'info' },
  { value: 'confirmed', label: 'Confirmed', tone: 'good' },
  { value: 'declined', label: 'Declined', tone: 'bad' },
  { value: 'appeared', label: 'Appeared', tone: 'brand' },
]

export const SUBJECTS = [
  'Pharmacology',
  'Microbiology',
  'Pathology',
  'Physiology',
  'Anatomy',
  'Biochemistry',
  'Forensic Medicine',
  'Community Medicine',
  'General Medicine',
  'General Surgery',
  'OBG',
  'Pediatrics',
  'Ophthalmology',
  'ENT',
]

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]
