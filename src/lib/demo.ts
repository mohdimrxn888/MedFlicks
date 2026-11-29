// Sample data for local development only (`npm run dev` with no Supabase keys).
// Never loaded in a production build.
import { addDaysIso, todayIso } from './dates'
import { emptyDb, type Activity, type Ambassador, type Db, type Guest, type OriginalsSession } from './types'

const d = (offset: number) => addDaysIso(todayIso(), offset)
const ts = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString()
let n = 0
const id = () => `demo-${++n}`

export const DEMO_ADMIN_ID = 'demo-admin'

export function demoSeed(): Db {
  n = 0
  const db = emptyDb()

  db.profiles = [
    { id: DEMO_ADMIN_ID, email: 'you@example.com', full_name: 'Demo Business Developer', title: 'Business Developer', role: 'admin', created_at: ts(-80) },
    { id: 'demo-viewer', email: 'team@example.com', full_name: 'MedFlicks Team', title: 'Founder', role: 'viewer', created_at: ts(-70) },
    { id: 'demo-pending', email: 'new.member@example.com', full_name: 'New Teammate', title: '', role: 'pending', created_at: ts(-1) },
  ]

  const amb = (p: Partial<Ambassador> & Pick<Ambassador, 'full_name' | 'college_name'>, created: number): Ambassador => ({
    id: id(),
    phone: null, email: null, instagram: null, college_city: null, college_state: null, university: null,
    course: 'MBBS', year_of_study: '2nd Year', status: 'active', referral_code: null, joined_on: null,
    last_contacted_on: null, quality_rating: null, engagement: null, notes: null,
    created_at: ts(created), updated_at: ts(created),
    ...p,
  })

  db.ambassadors = [
    amb({ full_name: 'Aisha Rahman', phone: '9876543210', email: 'aisha@example.com', instagram: '@aisha.meds', college_name: 'Government Medical College', college_city: 'Kozhikode', college_state: 'Kerala', university: 'KUHS', year_of_study: '2nd Year', status: 'active', referral_code: 'AISHA10', joined_on: d(-60), last_contacted_on: d(-2), quality_rating: 5, engagement: 'high' }, -64),
    amb({ full_name: 'Rohan Mehta', phone: '+91 98200 11223', college_name: 'Seth GS Medical College', college_city: 'Mumbai', college_state: 'Maharashtra', university: 'MUHS', year_of_study: '3rd Year (Part 1)', status: 'active', referral_code: 'ROHAN10', joined_on: d(-45), last_contacted_on: d(-19), quality_rating: 4, engagement: 'medium' }, -50),
    amb({ full_name: 'Sneha Iyer', phone: '9840012345', college_name: 'Madras Medical College', college_city: 'Chennai', college_state: 'Tamil Nadu', university: 'TN Dr. MGR Medical University', year_of_study: '1st Year', status: 'onboarding', last_contacted_on: d(-4) }, -9),
    amb({ full_name: 'Arjun Nair', phone: '9447001122', college_name: 'Amrita Institute of Medical Sciences', college_city: 'Kochi', college_state: 'Kerala', year_of_study: 'Final Year (Part 2)', status: 'active', referral_code: 'ARJUN10', joined_on: d(-30), last_contacted_on: d(-6), quality_rating: 4, engagement: 'high' }, -33),
    amb({ full_name: 'Fatima Sheikh', phone: '9900112233', college_name: 'Bangalore Medical College', college_city: 'Bengaluru', college_state: 'Karnataka', year_of_study: '2nd Year', status: 'contacted', last_contacted_on: d(-1) }, -3),
    amb({ full_name: 'Karthik Reddy', phone: '9000012345', college_name: 'Osmania Medical College', college_city: 'Hyderabad', college_state: 'Telangana', year_of_study: '3rd Year (Part 1)', status: 'prospect' }, -1),
    amb({ full_name: 'Priya Das', phone: '9830012345', college_name: 'Medical College Kolkata', college_city: 'Kolkata', college_state: 'West Bengal', year_of_study: 'Intern', status: 'inactive', referral_code: 'PRIYA10', joined_on: d(-75), last_contacted_on: d(-40), quality_rating: 2, engagement: 'low' }, -78),
  ]
  const [aisha, rohan, sneha, arjun, fatima, karthik, priya] = db.ambassadors

  const act = (a: Ambassador, off: number, kind: Activity['kind'], title: string, reach: number | null = null, details: string | null = null): Activity => ({
    id: id(), ambassador_id: a.id, activity_date: d(off), kind, title, details, students_reached: reach, link: null, created_at: ts(off), updated_at: ts(off),
  })
  db.ambassador_activities = [
    act(aisha, -1, 'promotion', 'Pharmacology mnemonic reel shared in batch WhatsApp groups', 240),
    act(arjun, -2, 'campaign', 'Ran the November exam-prep offer in 3 class groups', 180),
    act(sneha, -4, 'onboarding', 'Onboarding call — explained referral code & campaign calendar'),
    act(fatima, -1, 'outreach', 'First call — interested, sharing with college council'),
    act(karthik, -1, 'outreach', 'Reached out on Instagram DM'),
    act(rohan, -8, 'promotion', 'Library poster + QR code put up', 120),
    act(aisha, -9, 'support', 'Helped resolve app login issue for 4 students'),
    act(arjun, -12, 'promotion', 'Micro session with juniors on visual memorisation', 60),
    act(aisha, -16, 'campaign', 'Diwali offer broadcast to 2 batches', 300),
    act(rohan, -20, 'review', 'Monthly quality review — good reach, low conversion'),
    act(priya, -38, 'promotion', 'Shared Microbiology flicks in hostel group', 90),
    act(aisha, -27, 'promotion', 'Stall at college fest', 400),
    act(arjun, -29, 'onboarding', 'Onboarded and shared starter kit'),
    act(rohan, -44, 'onboarding', 'Onboarding call'),
    act(aisha, -55, 'promotion', 'Exam season push in batch groups', 200),
  ]

  const sale = (a: Ambassador, off: number, qty: number, amount: number, product = 'MedFlicks Pro — annual') => ({
    id: id(), ambassador_id: a.id, sale_date: d(off), product, quantity: qty, amount, referral_code: a.referral_code, notes: null, created_at: ts(off), updated_at: ts(off),
  })
  db.ambassador_sales = [
    sale(aisha, -1, 3, 4497), sale(arjun, -2, 2, 2998), sale(aisha, -10, 1, 1499), sale(rohan, -8, 1, 1499),
    sale(aisha, -17, 4, 5996), sale(arjun, -15, 1, 1499), sale(priya, -39, 1, 999, 'Microbiology module'), sale(aisha, -30, 2, 2998),
  ]

  db.ambassador_updates = [
    { id: id(), sent_on: d(-2), kind: 'offer', title: 'Exam-prep offer: 20% off annual plan till 10 Dec', message: 'Use your referral code; share the poster in batch groups.', audience: 'All active ambassadors', recipients: 4, created_at: ts(-2), updated_at: ts(-2) },
    { id: id(), sent_on: d(-9), kind: 'campaign', title: 'Pharmacology week campaign brief', message: 'Daily reel + story template for 5 days.', audience: 'All ambassadors', recipients: 6, created_at: ts(-9), updated_at: ts(-9) },
    { id: id(), sent_on: d(-23), kind: 'instruction', title: 'How to log students reached', message: null, audience: 'All ambassadors', recipients: 5, created_at: ts(-23), updated_at: ts(-23) },
  ]

  db.feedback = [
    { id: id(), received_on: d(-1), source: 'student', ambassador_id: aisha.id, college: aisha.college_name, category: 'content', summary: 'Students want more Microbiology bug-drug flicks before university exams.', shared_with_team: true, action_taken: 'Shared with content team', created_at: ts(-1), updated_at: ts(-1) },
    { id: id(), received_on: d(-5), source: 'ambassador', ambassador_id: rohan.id, college: rohan.college_name, category: 'pricing', summary: 'Juniors find the annual plan steep — ask for a semester plan.', shared_with_team: false, action_taken: null, created_at: ts(-5), updated_at: ts(-5) },
    { id: id(), received_on: d(-13), source: 'student', ambassador_id: null, college: 'Madras Medical College', category: 'app', summary: 'Offline download would help in hostels with poor Wi-Fi.', shared_with_team: true, action_taken: null, created_at: ts(-13), updated_at: ts(-13) },
  ]

  const g = (off: number, category: 'hook' | 'format' | 'trend' | 'audio' | 'creator_feedback' | 'automation' | 'cta' | 'growth', title: string, status: 'submitted' | 'in_review' | 'accepted' | 'implemented' | 'declined', extra: Record<string, unknown> = {}) => ({
    id: id(), contributed_on: d(off), category, title, details: null, platform: 'instagram' as const, link: null, creator_name: null, target_metric: null, status, outcome: null, created_at: ts(off), updated_at: ts(off), ...extra,
  })
  db.growth_contributions = [
    g(-1, 'hook', '"Your professor won\'t tell you this mnemonic…" opener for Pharma reels', 'submitted', { target_metric: 'retention', details: 'Open on the drug name in red, cut to the visual cue in under 1.5s.' }),
    g(-2, 'audio', 'Trending audio: slowed lo-fi beat used in study-with-me reels', 'accepted', { target_metric: 'shares' }),
    g(-3, 'creator_feedback', 'Feedback on Microbiology reel #14 — CTA came too late', 'implemented', { creator_name: 'Content creator A', target_metric: 'conversion', details: 'Move the "comment FLICK" CTA to the 6-second mark.' }),
    g(-6, 'automation', 'Comment "FLICK" → auto-DM with free sample chapter', 'in_review', { target_metric: 'traffic' }),
    g(-9, 'format', '"Guess the drug from the visual" carousel series', 'accepted', { target_metric: 'comments' }),
    g(-15, 'trend', 'Exam-season "day before viva" trend adaptation', 'implemented', { target_metric: 'saves' }),
    g(-18, 'cta', 'Pin a comment with the app link on every reel', 'accepted', { target_metric: 'conversion' }),
    g(-24, 'growth', 'Collab reels with college ambassadors for local reach', 'submitted'),
    g(-33, 'hook', 'Start reels with a wrong answer, then correct it', 'declined'),
    g(-40, 'audio', 'Bollywood throwback audio for Anatomy memes', 'implemented'),
  ]

  const s = (off: number, title: string, subject: string, status: OriginalsSession['status'], extra: Partial<OriginalsSession> = {}): OriginalsSession => ({
    id: id(), session_date: d(off), title, subject, topic: null, format: 'Live panel', clips: null, status, approval: status === 'published' ? 'approved' : 'not_submitted',
    recording_link: null, published_link: null, views: null, ambassadors_engaged: null, new_leads: null, notes: null, created_at: ts(off - 7), updated_at: ts(off), ...extra,
  })
  db.originals_sessions = [
    s(9, 'Antibiotics in 30 minutes', 'Pharmacology', 'scheduled', { topic: 'Cell-wall inhibitors & visual cues', clips: 'Penicillin "shield" flick, cephalosporin generations flick' }),
    s(-5, 'Gram-positive cocci, visually', 'Microbiology', 'held', { approval: 'pending', ambassadors_engaged: 3, new_leads: 2, topic: 'Staph vs Strep' }),
    s(-19, 'Autonomic drugs without tears', 'Pharmacology', 'published', { views: 4200, ambassadors_engaged: 4, new_leads: 3 }),
    s(-33, 'Viral hepatitis markers', 'Microbiology', 'published', { views: 2900, ambassadors_engaged: 2, new_leads: 1 }),
    s(-47, 'NSAIDs & the COX story', 'Pharmacology', 'published', { views: 3100, ambassadors_engaged: 2, new_leads: 2 }),
  ]
  const [next, recent, s2] = db.originals_sessions
  const guest = (sessionId: string, name: string, designation: string, status: Guest['status'], off: number): Guest => ({
    id: id(), session_id: sessionId, name, designation, college: null, phone: '9876500000', email: null, status, notes: null, created_at: ts(off), updated_at: ts(off),
  })
  db.originals_guests = [
    guest(next.id, 'Dr. Guest Speaker', 'Assistant Professor, Pharmacology', 'confirmed', -2),
    guest(next.id, 'Topper, 3rd Year', 'Student guest', 'invited', -1),
    guest(recent.id, 'Dr. Microbiology Faculty', 'Associate Professor', 'appeared', -12),
    guest(recent.id, aisha.full_name, 'College ambassador', 'appeared', -12),
    guest(s2.id, 'Senior resident', 'PG, Pharmacology', 'appeared', -25),
  ]

  return db
}
