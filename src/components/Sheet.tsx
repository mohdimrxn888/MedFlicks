import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Bottom sheet for phones: slides up from the bottom, thumb-friendly, respects the home bar. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-sheet-up pb-safe relative flex max-h-[85dvh] w-full flex-col rounded-t-3xl border-t border-line-strong bg-panel shadow-2xl shadow-black/40">
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden />
        {title && (
          <div className="flex shrink-0 items-center justify-between px-5 pt-2 pb-1">
            <h2 className="text-base font-semibold text-fg">{title}</h2>
            <button onClick={onClose} className="-mr-2 grid size-10 cursor-pointer place-items-center rounded-full text-muted active:bg-raised" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
        )}
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

/** A big, tappable row for use inside a Sheet. */
export function SheetItem({ icon, children, onClick, active, danger }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; active?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] active:bg-raised ${
        active ? 'bg-raised font-medium text-fg' : danger ? 'text-bad-text' : 'text-fg'
      }`}
    >
      {icon && <span className="grid size-6 shrink-0 place-items-center text-muted">{icon}</span>}
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}
