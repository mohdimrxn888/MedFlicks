// Sample data for local development only (`npm run dev` with no Supabase keys).
// Never loaded in a production build.
import { addDaysIso, todayIso } from './dates'
import { emptyDb, type Activity, type Ambassador, type Db, type Guest, type Message, type OriginalsSession, type Reel } from './types'

const d = (offset: number) => addDaysIso(todayIso(), offset)
const ts = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString()
let n = 0
const id = () => `demo-${++n}`

export const DEMO_ADMIN_ID = 'demo-admin'

export function demoSeed(): Db {
  n = 0
  const db = emptyDb()

  db.profiles = [
    { id: DEMO_ADMIN_ID, email: 'you@example.com', full_name: 'Demo Business Developer', title: 'Business Developer', role: 'admin', requested_role: null, created_at: ts(-80) },
    { id: 'demo-viewer', email: 'manager@example.com', full_name: 'MedFlicks Manager', title: 'Manager', role: 'viewer', requested_role: 'admin', created_at: ts(-70) },
    { id: 'demo-pending', email: 'new.admin@example.com', full_name: 'New Teammate', title: '', role: 'pending', requested_role: 'admin', created_at: ts(-1) },
    { id: 'demo-amb', email: 'aisha@example.com', full_name: 'Aisha Rahman', title: '', role: 'ambassador', requested_role: 'ambassador', created_at: ts(-64) },
    { id: 'demo-inf', email: 'zoya@example.com', full_name: 'Zoya Khan', title: '', role: 'ambassador', requested_role: 'influencer', created_at: ts(-20) },
  ]

  const amb = (p: Partial<Ambassador> & Pick<Ambassador, 'full_name' | 'college_name'>, created: number): Ambassador => ({
    id: id(),
    user_id: null, kind: 'ambassador', country: 'IN',
    phone: null, email: null, instagram: null, college_city: null, college_state: null, university: null,
    course: 'MBBS', year_of_study: '2nd Year', status: 'active', referral_code: null, joined_on: null,
    last_contacted_on: null, quality_rating: null, engagement: null, notes: null,
    created_at: ts(created), updated_at: ts(created),
    ...p,
  })

  db.ambassadors = [
    amb({ full_name: 'Aisha Rahman', user_id: 'demo-amb', phone: '9876543210', email: 'aisha@example.com', instagram: '@aisha.meds', college_name: 'Government Medical College', college_city: 'Kozhikode', college_state: 'Kerala', university: 'KUHS', year_of_study: '2nd Year', status: 'active', referral_code: 'AISHA10', joined_on: d(-60), last_contacted_on: d(-2), quality_rating: 5, engagement: 'high' }, -64),
    amb({ full_name: 'Rohan Mehta', kind: 'both', phone: '+91 98200 11223', instagram: '@rohan.reels', college_name: 'Seth GS Medical College', college_city: 'Mumbai', college_state: 'Maharashtra', university: 'MUHS', year_of_study: '3rd Year', status: 'active', referral_code: 'ROHAN10', joined_on: d(-45), last_contacted_on: d(-19), quality_rating: 4, engagement: 'medium' }, -50),
    amb({ full_name: 'Sneha Iyer', phone: '9840012345', college_name: 'Madras Medical College', college_city: 'Chennai', college_state: 'Tamil Nadu', university: 'TN Dr. MGR Medical University', year_of_study: '1st Year', status: 'onboarding', last_contacted_on: d(-4) }, -9),
    amb({ full_name: 'Arjun Nair', phone: '9447001122', college_name: 'Amrita Institute of Medical Sciences', college_city: 'Kochi', college_state: 'Kerala', year_of_study: 'Final Year', status: 'active', referral_code: 'ARJUN10', joined_on: d(-30), last_contacted_on: d(-6), quality_rating: 4, engagement: 'high' }, -33),
    amb({ full_name: 'Fatima Sheikh', kind: 'influencer', country: 'UZ', phone: '+998 90 123 45 67', instagram: '@fatima.in.tashkent', college_name: 'Tashkent Medical Academy', college_city: 'Tashkent', year_of_study: '4th Year', status: 'active', joined_on: d(-25), last_contacted_on: d(-1) }, -26),
    amb({ full_name: 'Karthik Reddy', country: 'RU', phone: '9000012345', college_name: 'Kazan Federal University', college_city: 'Kazan', year_of_study: '5th Year', status: 'prospect' }, -1),
    amb({ full_name: 'Priya Das', kind: 'influencer', country: 'EG', phone: '9830012345', instagram: '@dr.priya.cairo', college_name: 'Cairo University', college_city: 'Cairo', year_of_study: '6th Year', status: 'inactive', referral_code: 'PRIYA10', joined_on: d(-75), last_contacted_on: d(-40), quality_rating: 2, engagement: 'low' }, -78),
    amb({ full_name: 'Zoya Khan', user_id: 'demo-inf', kind: 'influencer', country: 'GE', phone: '+995 555 12 34 56', email: 'zoya@example.com', instagram: '@zoya.studies.mbbs', college_name: 'Tbilisi State Medical University', college_city: 'Tbilisi', year_of_study: '3rd Year', status: 'active', joined_on: d(-20) }, -20),
    amb({ full_name: 'Rahul Verma', kind: 'both', country: 'KG', phone: '+996 700 123 456', instagram: '@rahul.bishkek', college_name: 'Kyrgyz State Medical Academy', college_city: 'Bishkek', year_of_study: '2nd Year', status: 'active', referral_code: 'RAHUL10', joined_on: d(-12), last_contacted_on: d(-3) }, -12),
  ]
  const [aisha, rohan, sneha, arjun, fatima, karthik, priya, zoya, rahul] = db.ambassadors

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
    act(rahul, -3, 'promotion', 'Shared MedFlicks app in Indian students group, Bishkek', 150),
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
    meet_link: null, recording_link: null, published_link: null, views: null, ambassadors_engaged: null, new_leads: null, notes: null, created_at: ts(off - 7), updated_at: ts(off), ...extra,
  })
  db.originals_sessions = [
    s(9, 'Myth or fact: antibiotics edition', 'Pharmacology', 'scheduled', { topic: 'Students react to common antibiotic myths', format: 'Google Meet panel', meet_link: 'https://meet.google.com/abc-defg-hij', clips: 'Penicillin "shield" flick, cephalosporin generations flick' }),
    s(-5, 'Reacting to viral “doctor” reels', 'Microbiology', 'held', { approval: 'pending', ambassadors_engaged: 3, new_leads: 2, topic: 'Students react to viral health reels', format: 'Reaction session', recording_link: 'https://drive.google.com/file/d/demo' }),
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

  const reel = (member: Ambassador | null, off: number, title: string, views: number | null, session: OriginalsSession | null = null): Reel => ({
    id: id(), member_id: member?.id ?? null, session_id: session?.id ?? null, posted_on: d(off), title,
    url: 'https://www.instagram.com/reel/demo/', platform: 'instagram', views, created_at: ts(off), updated_at: ts(off),
  })
  const [, held, pub1, pub2] = db.originals_sessions
  db.reels = [
    reel(zoya, -1, 'Day in the life: MBBS in Tbilisi', 12400),
    reel(zoya, -4, '3 anatomy mnemonics that saved my exam', 8800),
    reel(zoya, -9, 'Reacting to “MBBS abroad is easy” myths', 21000),
    reel(zoya, -15, 'How I use MedFlicks before vivas', 5600),
    reel(fatima, -2, 'Uzbekistan hostel tour + study setup', 9100),
    reel(fatima, -8, 'Pharma flashcards with MedFlicks', 4300),
    reel(fatima, -18, 'Myth: you can skip Biochem', 7700),
    reel(rohan, -3, 'Pharmacology in 60 seconds', 6200),
    reel(rohan, -11, 'Ward round survival tips', 3900),
    reel(rahul, -2, 'First week in Bishkek', 2500),
    reel(priya, -41, 'Cairo University campus tour', 3000),
    reel(null, -3, 'Students react: “Vitamin C cures colds”', 15200, held),
    reel(null, -4, 'Viral reel or real medicine?', 9800, held),
    reel(null, -17, 'Autonomic drugs — the 30-sec version', 11000, pub1),
    reel(null, -31, 'Hepatitis markers myth buster', 7400, pub2),
  ]
  void karthik
  void sneha

  return db
}

export function demoChatSeed(): Message[] {
  const t = (minsAgo: number) => new Date(Date.now() - minsAgo * 60000).toISOString()
  return [
    { id: 'chat-1', channel: 'idea', author_id: DEMO_ADMIN_ID, author_name: 'Demo Business Developer', author_role: 'admin', body: 'Next Originals: “Myth or fact — antibiotics edition”. Drop myth videos you’ve seen this week 👇', created_at: t(60 * 26) },
    { id: 'chat-2', channel: 'myth', author_id: 'demo-inf', author_name: 'Zoya Khan', author_role: 'influencer', body: 'This one says antibiotics cure the flu 😬 https://www.instagram.com/reel/demo-myth/', created_at: t(60 * 25) },
    { id: 'chat-3', channel: 'reaction', author_id: 'demo-amb', author_name: 'Aisha Rahman', author_role: 'ambassador', body: 'Good reaction format we could copy: https://www.youtube.com/watch?v=demo', created_at: t(60 * 5) },
    { id: 'chat-4', channel: 'general', author_id: DEMO_ADMIN_ID, author_name: 'Demo Business Developer', author_role: 'admin', body: 'Meet link for Friday is on the Originals page. Join 5 min early so we can test audio!', created_at: t(42) },
  ]
}

