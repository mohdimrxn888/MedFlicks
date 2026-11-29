import { AtSign, Mail, MessageCircle, Phone } from 'lucide-react'
import { firstName, instaLink, telLink, waLink } from '../lib/format'
import { cx } from './ui'

/** Opens a WhatsApp chat with a friendly greeting pre-filled. */
export function WhatsAppButton({ name, phone, compact, className }: { name: string; phone: string | null; compact?: boolean; className?: string }) {
  const href = waLink(phone, `Hi ${firstName(name)}, `)
  if (!href)
    return compact ? null : (
      <span className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs text-faint" title="Add a valid phone number to enable WhatsApp">
        No number
      </span>
    )
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`Message ${name} on WhatsApp`}
      onClick={(e) => e.stopPropagation()}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-wa/35 bg-wa/10 font-medium text-wa-text transition-colors hover:bg-wa/20',
        compact ? 'size-11 sm:size-8' : 'h-10 px-3 text-[13px] sm:h-8 sm:px-2.5 sm:text-xs',
        className,
      )}
    >
      <MessageCircle className={compact ? 'size-5 sm:size-3.5' : 'size-4 sm:size-3.5'} />
      {!compact && 'WhatsApp'}
      {compact && <span className="sr-only">WhatsApp {name}</span>}
    </a>
  )
}

export function ContactLinks({ name, phone, email, instagram }: { name: string; phone?: string | null; email?: string | null; instagram?: string | null }) {
  const tel = telLink(phone)
  const ig = instaLink(instagram)
  const cls = 'inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-raised px-3 text-[13px] font-medium text-fg hover:bg-hover sm:h-8 sm:px-2.5 sm:text-xs'
  return (
    <div className="flex flex-wrap gap-2">
      <WhatsAppButton name={name} phone={phone ?? null} />
      {tel && (
        <a href={tel} className={cls}>
          <Phone className="size-3.5 text-muted" /> Call
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className={cls}>
          <Mail className="size-3.5 text-muted" /> Email
        </a>
      )}
      {ig && (
        <a href={ig} target="_blank" rel="noopener noreferrer" className={cls}>
          <AtSign className="size-3.5 text-muted" /> Instagram
        </a>
      )}
    </div>
  )
}
