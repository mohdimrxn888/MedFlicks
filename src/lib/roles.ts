import { Clapperboard, TrendingUp, Users, type LucideIcon } from 'lucide-react'

export type RoleKey = 'amb' | 'growth' | 'orig'

export interface JobRole {
  key: RoleKey
  path: string
  name: string
  short: string
  /** categorical chart slot — validated for the dark surface */
  color: string
  icon: LucideIcon
  summary: string
  duties: string[]
}

export const JOB_ROLES: JobRole[] = [
  {
    key: 'amb',
    path: '/ambassadors',
    name: 'College Ambassador Management',
    short: 'Ambassadors',
    color: 'var(--color-role-amb)',
    icon: Users,
    summary: 'Recruiting, onboarding and supporting college ambassadors, and tracking the sales they drive.',
    duties: [
      'Identify and reach out to prospective college ambassadors',
      'Onboard, coordinate and support current and new ambassadors',
      'Communicate approved offers, campaign instructions and updates',
      'Help ambassadors run grassroots promotion in their colleges',
      'Collect feedback from ambassadors and students for the team',
      'Assess ambassador activity, quality and engagement',
      'Track ambassador-led activity and sales attribution',
    ],
  },
  {
    key: 'growth',
    path: '/growth',
    name: 'Content & Growth Support',
    short: 'Content & Growth',
    color: 'var(--color-role-growth)',
    icon: TrendingUp,
    summary: 'Creator and social-growth input: hooks, formats, trends, audio, creator feedback and automation ideas.',
    duties: [
      'Ideas for hooks, formats and trend-led concepts',
      'Trend and audio/music spotting for medical-student content',
      'Feedback on creator execution, content structure and CTAs',
      'Comment-to-DM and similar automation workflow ideas',
      'Suggestions to lift retention, shares, saves, comments, traffic and conversion',
      'Input on content made by other MedFlicks creators',
    ],
  },
  {
    key: 'orig',
    path: '/originals',
    name: 'MedFlicks Originals',
    short: 'Originals',
    color: 'var(--color-role-orig)',
    icon: Clapperboard,
    summary: 'Moderating one MedFlicks Originals session every two weeks — topics, clips and guests.',
    duties: [
      'Moderate one MedFlicks Originals session every two weeks',
      'Assist with topic and clip selection',
      'Identify, invite and coordinate suitable guests',
      'Use sessions to engage ambassadors and find new ones',
      'MedFlicks keeps final editorial and medical/scientific approval',
    ],
  },
]

export const roleOf = (key: RoleKey) => JOB_ROLES.find((r) => r.key === key)!
