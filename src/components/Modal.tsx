import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { isTouch } from '../lib/useMedia'

/** Centered dialog on desktop; full-width bottom sheet on phones. */
export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // on phones, focusing a field pops the keyboard over half the form — let them tap instead
    const t = isTouch() ? undefined : setTimeout(() => panel.current?.querySelector<HTMLElement>('input, select, textarea')?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      clearTimeout(t)
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panel}
        className={`dialog-panel relative flex max-h-[94dvh] w-full flex-col rounded-t-3xl border-t border-line-strong bg-panel shadow-2xl shadow-black/30 sm:max-h-[90dvh] sm:rounded-2xl sm:border ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        }`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 pt-2.5 pb-3.5 sm:pt-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold text-fg sm:text-base">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted sm:text-xs">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="-m-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-raised hover:text-fg" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  )
}
