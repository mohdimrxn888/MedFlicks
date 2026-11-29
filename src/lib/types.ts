export type Role = 'admin' | 'viewer' | 'ambassador' | 'pending'
export type MemberKind = 'ambassador' | 'influencer' | 'both'
/** what someone picked on the sign-up screen */
export type SignupAs = MemberKind | 'admin'

export interface Profile {
  id: string
  email: string
  full_name: string
  title: string
  role: Role
  requested_role: SignupAs | null
  created_at: string
}

export type AmbassadorStatus = 'prospect' | 'contacted' | 'onboarding' | 'active' | 'inactive' | 'dropped'

export interface Ambassador {
  id: string
  /** set when the person created their own account */
  user_id: string | null
  kind: MemberKind
  /** ISO country code of where they study */
  country: string
  full_name: string
  phone: string | null
  email: string | null
  instagram: string | null
  college_name: string
  college_city: string | null
  college_state: string | null
  university: string | null
  course: string | null
  year_of_study: string | null
  status: AmbassadorStatus
  referral_code: string | null
  joined_on: string | null
  last_contacted_on: string | null
  quality_rating: number | null
  engagement: 'high' | 'medium' | 'low' | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Activity {
  id: string
  ambassador_id: string
  activity_date: string
  kind: 'outreach' | 'onboarding' | 'support' | 'promotion' | 'campaign' | 'review' | 'other'
  title: string
  details: string | null
  students_reached: number | null
  link: string | null
  created_at: string
  updated_at: string
}

export interface Sale {
  id: string
  ambassador_id: string
  sale_date: string
  product: string | null
  quantity: number
  amount: number
  referral_code: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AmbUpdate {
  id: string
  sent_on: string
  kind: 'offer' | 'campaign' | 'instruction' | 'update'
  title: string
  message: string | null
  audience: string | null
  recipients: number | null
  created_at: string
  updated_at: string
}

export interface Feedback {
  id: string
  received_on: string
  source: 'ambassador' | 'student' | 'other'
  ambassador_id: string | null
  college: string | null
  category: 'product' | 'content' | 'pricing' | 'app' | 'campaign' | 'other'
  summary: string
  shared_with_team: boolean
  action_taken: string | null
  created_at: string
  updated_at: string
}

export interface Contribution {
  id: string
  contributed_on: string
  category: 'hook' | 'format' | 'trend' | 'audio' | 'creator_feedback' | 'automation' | 'cta' | 'growth'
  title: string
  details: string | null
  platform: 'instagram' | 'youtube' | 'whatsapp' | 'telegram' | 'other' | null
  link: string | null
  creator_name: string | null
  target_metric: 'retention' | 'shares' | 'saves' | 'comments' | 'traffic' | 'conversion' | null
  status: 'submitted' | 'in_review' | 'accepted' | 'implemented' | 'declined'
  outcome: string | null
  created_at: string
  updated_at: string
}

export interface OriginalsSession {
  id: string
  session_date: string
  title: string
  subject: string | null
  topic: string | null
  format: string | null
  clips: string | null
  meet_link: string | null
  status: 'planning' | 'scheduled' | 'held' | 'published' | 'cancelled'
  approval: 'not_submitted' | 'pending' | 'approved' | 'changes_requested'
  recording_link: string | null
  published_link: string | null
  views: number | null
  ambassadors_engaged: number | null
  new_leads: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Guest {
  id: string
  session_id: string
  name: string
  designation: string | null
  college: string | null
  phone: string | null
  email: string | null
  status: 'identified' | 'invited' | 'confirmed' | 'declined' | 'appeared'
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Reel {
  id: string
  /** influencer / ambassador who posted it (null for reels cut by MedFlicks from a session) */
  member_id: string | null
  session_id: string | null
  posted_on: string
  title: string
  url: string | null
  platform: 'instagram' | 'youtube' | 'other'
  views: number | null
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  channel: string
  author_id: string
  author_name: string
  author_role: string
  body: string
  created_at: string
}

export interface TableMap {
  profiles: Profile
  ambassadors: Ambassador
  ambassador_activities: Activity
  ambassador_sales: Sale
  ambassador_updates: AmbUpdate
  feedback: Feedback
  growth_contributions: Contribution
  originals_sessions: OriginalsSession
  originals_guests: Guest
  reels: Reel
}

export type TableName = keyof TableMap
export type Row<K extends TableName> = TableMap[K]
export type Db = { [K in TableName]: TableMap[K][] }

export const TABLES: TableName[] = [
  'profiles',
  'ambassadors',
  'ambassador_activities',
  'ambassador_sales',
  'ambassador_updates',
  'feedback',
  'growth_contributions',
  'originals_sessions',
  'originals_guests',
  'reels',
]

export const emptyDb = (): Db => ({
  profiles: [],
  ambassadors: [],
  ambassador_activities: [],
  ambassador_sales: [],
  ambassador_updates: [],
  feedback: [],
  growth_contributions: [],
  originals_sessions: [],
  originals_guests: [],
  reels: [],
})
