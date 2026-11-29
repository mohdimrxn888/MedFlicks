import {
  AM, AZ, BD, BG, BY, CN, CZ, EG, GE, HU, IN, IR, IT, KG, KZ, LT, LV, MD, MU, MY, NP, PH, PL, RO, RS, RU, TJ, UA, UZ, VN,
} from 'country-flag-icons/react/3x2'
import { Globe } from 'lucide-react'
import { countryName } from '../lib/countries'
import { cx } from './ui'

const FLAGS: Record<string, typeof IN> = {
  AM, AZ, BD, BG, BY, CN, CZ, EG, GE, HU, IN, IR, IT, KG, KZ, LT, LV, MD, MU, MY, NP, PH, PL, RO, RS, RU, TJ, UA, UZ, VN,
}

/** Small rectangular flag (SVG, so it also renders on Windows where flag emojis don't). */
export function Flag({ code, className }: { code: string | null | undefined; className?: string }) {
  const F = code ? FLAGS[code] : undefined
  if (!F) return <Globe className={cx('inline-block h-3.5 w-[21px] shrink-0 text-muted', className)} aria-hidden />
  return <F title={countryName(code)} className={cx('inline-block h-3.5 w-[21px] shrink-0 rounded-[2px] ring-1 ring-black/10', className)} />
}

export function CountryLabel({ code, className }: { code: string | null | undefined; className?: string }) {
  return (
    <span className={cx('inline-flex min-w-0 items-center gap-1.5', className)}>
      <Flag code={code} />
      <span className="truncate">{countryName(code)}</span>
    </span>
  )
}
