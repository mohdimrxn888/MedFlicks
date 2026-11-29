const inrFmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const numFmt = new Intl.NumberFormat('en-IN')

export const inr = (n: number | null | undefined) => inrFmt.format(Number(n ?? 0))
export const num = (n: number | null | undefined) => numFmt.format(Number(n ?? 0))

/** Digits suitable for wa.me — assumes India (+91) for bare 10-digit numbers. */
export function waNumber(phone: string | null | undefined, defaultCountry = '91'): string | null {
  if (!phone) return null
  let d = phone.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (d.length === 10) d = defaultCountry + d
  return d.length >= 11 && d.length <= 15 ? d : null
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  const n = waNumber(phone)
  if (!n) return null
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export function telLink(phone: string | null | undefined): string | null {
  const n = waNumber(phone)
  return n ? `tel:+${n}` : null
}

export function instaLink(handle: string | null | undefined): string | null {
  if (!handle) return null
  const h = handle.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/.*$/, '')
  return h ? `https://instagram.com/${h}` : null
}

export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null
  const t = u.trim()
  if (/^https?:\/\//i.test(t)) return t
  if (/^[\w-]+(\.[\w-]+)+/.test(t)) return `https://${t}`
  return null
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
