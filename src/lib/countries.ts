// Countries where Indian students commonly study MBBS, with the number of
// study years shown in the "Year of study" dropdown.
//
// Durations follow the usual programme length offered to Indian students,
// internship included (NMC requires ≥54 months of study + a 12-month
// internship at the same university). India and Nepal list years 1–4 and then
// "Final Year". Adjust `years` here if a university differs.

export interface Country {
  code: string // ISO 3166-1 alpha-2 (also used to pick the flag)
  name: string
  years: number // total years of study
  finalYearLabel?: boolean // India-style: 1st–4th, then "Final Year"
}

export const COUNTRIES: Country[] = [
  { code: 'IN', name: 'India', years: 5, finalYearLabel: true },
  { code: 'AM', name: 'Armenia', years: 6 },
  { code: 'AZ', name: 'Azerbaijan', years: 6 },
  { code: 'BD', name: 'Bangladesh', years: 6 },
  { code: 'BY', name: 'Belarus', years: 6 },
  { code: 'BG', name: 'Bulgaria', years: 6 },
  { code: 'CN', name: 'China', years: 6 },
  { code: 'CZ', name: 'Czech Republic', years: 6 },
  { code: 'EG', name: 'Egypt', years: 7 },
  { code: 'GE', name: 'Georgia', years: 6 },
  { code: 'HU', name: 'Hungary', years: 6 },
  { code: 'IR', name: 'Iran', years: 7 },
  { code: 'IT', name: 'Italy', years: 6 },
  { code: 'KZ', name: 'Kazakhstan', years: 6 },
  { code: 'KG', name: 'Kyrgyzstan', years: 6 },
  { code: 'LV', name: 'Latvia', years: 6 },
  { code: 'LT', name: 'Lithuania', years: 6 },
  { code: 'MY', name: 'Malaysia', years: 5 },
  { code: 'MU', name: 'Mauritius', years: 6 },
  { code: 'MD', name: 'Moldova', years: 6 },
  { code: 'NP', name: 'Nepal', years: 5, finalYearLabel: true },
  { code: 'PH', name: 'Philippines', years: 6 },
  { code: 'PL', name: 'Poland', years: 6 },
  { code: 'RO', name: 'Romania', years: 6 },
  { code: 'RU', name: 'Russia', years: 6 },
  { code: 'RS', name: 'Serbia', years: 6 },
  { code: 'TJ', name: 'Tajikistan', years: 6 },
  { code: 'UA', name: 'Ukraine', years: 6 },
  { code: 'UZ', name: 'Uzbekistan', years: 6 },
  { code: 'VN', name: 'Vietnam', years: 6 },
  { code: 'OT', name: 'Other country', years: 7 },
]

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export const countryOf = (code: string | null | undefined): Country | undefined => (code ? BY_CODE.get(code) : undefined)
export const countryName = (code: string | null | undefined) => countryOf(code)?.name ?? code ?? '—'

const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} Year`

/** Year-of-study choices for a country: India → 1st…4th, Final Year; Uzbekistan → 1st…6th; Egypt → 1st…7th. */
export function yearsFor(code: string | null | undefined): string[] {
  const c = countryOf(code)
  if (!c) return []
  if (c.finalYearLabel) return [...Array.from({ length: c.years - 1 }, (_, i) => ordinal(i + 1)), 'Final Year']
  return Array.from({ length: c.years }, (_, i) => ordinal(i + 1))
}

/** Sort order for year labels across countries (1st … 7th, Final Year last). */
export function yearRank(label: string | null | undefined): number {
  if (!label) return 99
  if (/final/i.test(label)) return 50
  const m = label.match(/^(\d+)/)
  return m ? Number(m[1]) : 90
}
