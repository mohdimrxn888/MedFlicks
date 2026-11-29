import { Check, Copy, Link2, MessageCircle, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Modal } from './Modal'
import { Button } from './ui'

export const joinLink = () => `${window.location.origin}/join`

/** "Invite" button → dialog with the account-creation link to send to ambassadors & influencers. */
export function InviteButton({ variant = 'secondary' }: { variant?: 'primary' | 'secondary' }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const link = joinLink()
  const message = `Hi! Join MedFlicks as a Campus Ambassador or Influencer 🎓🎬\nCreate your account here (takes 1 minute): ${link}`
  // phones: the system share sheet (WhatsApp, Instagram, Telegram, SMS…)
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      // older phone browsers: fall back to selecting the text
      const input = document.querySelector<HTMLInputElement>('input[aria-label="Join link"]')
      input?.select()
      document.execCommand?.('copy')
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const share = async () => {
    try {
      await navigator.share({ title: 'Join MedFlicks', text: message.replace(link, '').trim(), url: link })
    } catch {
      // cancelled — nothing to do
    }
  }

  return (
    <>
      <Button variant={variant} icon={Link2} onClick={() => setOpen(true)}>
        Invite
      </Button>
      <Modal open={open} title="Invite ambassadors & influencers" subtitle="Anyone with this link can create an account and join straight away." onClose={() => setOpen(false)}>
        <div className="space-y-3 px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:space-y-4">
          <div className="flex gap-2">
            <input className="field font-mono text-xs" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Join link" />
            <Button variant="primary" icon={copied ? Check : Copy} onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          {canShare && (
            <Button className="h-12 w-full sm:hidden" icon={Share2} onClick={share}>
              Share…
            </Button>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-lg border border-wa/35 bg-wa/10 text-[15px] font-medium text-wa-text hover:bg-wa/20 sm:h-10 sm:text-sm"
          >
            <MessageCircle className="size-4" /> Share on WhatsApp
          </a>
          <p className="text-[13px] text-muted sm:text-xs">
            They pick <span className="text-fg">Campus Ambassador</span>, <span className="text-fg">Influencer</span> or <span className="text-fg">both</span>, then add their
            country, college, year, city, WhatsApp and Instagram. They’ll show up in your roster instantly. Admin requests wait for your approval on the Team page.
          </p>
        </div>
      </Modal>
    </>
  )
}
