import { Clapperboard, Film, Megaphone, MessagesSquare, Users, Workflow, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { firstName } from '../lib/format'
import type { MemberKind } from '../lib/types'

interface Variant {
  emoji: string
  color: string
  title: (first: string) => string
  subtitle: (college: string) => string
  steps: Array<[LucideIcon, string]>
  cta: string
}

const VARIANTS: Record<MemberKind, Variant> = {
  ambassador: {
    emoji: '🎓',
    color: 'var(--color-role-amb)',
    title: (n) => `Welcome to the crew, ${n}!`,
    subtitle: (c) => `You’re now the MedFlicks Campus Ambassador${c ? ` at ${c}` : ''}. Your college, your community — let’s make it big.`,
    steps: [
      [Megaphone, 'Share MedFlicks offers and updates in your batch groups'],
      [Workflow, 'Log what you do each week — every bit counts'],
      [Clapperboard, 'Join MedFlicks Originals sessions and bring your friends'],
    ],
    cta: 'Let’s go 🚀',
  },
  influencer: {
    emoji: '🎬',
    color: 'var(--color-brand-hi)',
    title: (n) => `Lights, camera, ${n}!`,
    subtitle: () => 'You’re officially a MedFlicks Influencer. Time to make medicine go viral — the right way.',
    steps: [
      [Film, 'Post your reels and add the links here so they count'],
      [MessagesSquare, 'Drop myth videos and reaction ideas in Discussion'],
      [Clapperboard, 'Get featured in MedFlicks Originals on Google Meet'],
    ],
    cta: 'Start creating ✨',
  },
  both: {
    emoji: '⚡',
    color: 'var(--color-violet)',
    title: (n) => `Double power, ${n}!`,
    subtitle: (c) => `Campus Ambassador and Influencer${c ? ` at ${c}` : ''} — you’re doing it all, and we love it.`,
    steps: [
      [Users, 'Grow MedFlicks in your college and batch groups'],
      [Film, 'Post reels and add the links here so they count'],
      [Clapperboard, 'Join Originals sessions and the Discussion'],
    ],
    cta: 'Let’s do this 🔥',
  },
}

const CONFETTI_COLORS = ['var(--color-brand-hi)', 'var(--color-role-amb)', 'var(--color-role-orig)', 'var(--color-warn)', 'var(--color-violet)']

export function WelcomePopup({ kind, name, college, onClose }: { kind: MemberKind; name: string; college?: string | null; onClose: () => void }) {
  const v = VARIANTS[kind] ?? VARIANTS.ambassador
  const btn = useRef<HTMLButtonElement>(null)
  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 160,
        spin: 360 + Math.random() * 540,
        size: 6 + Math.random() * 6,
        round: Math.random() > 0.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    [],
  )

  useEffect(() => {
    btn.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-pop-in relative w-full max-w-md overflow-hidden rounded-3xl border border-line-strong bg-panel shadow-2xl shadow-black/40">
        {/* confetti */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden" aria-hidden>
          {pieces.map((p, i) => (
            <span
              key={i}
              className="confetti-piece absolute top-0 block"
              style={{
                left: `${p.left}%`,
                width: p.size,
                height: p.round ? p.size : p.size * 0.45,
                borderRadius: p.round ? 999 : 2,
                background: p.color,
                animation: `confetti-fall ${p.dur}s ease-in ${p.delay}s both`,
                ['--drift' as string]: `${p.drift}px`,
                ['--spin' as string]: `${p.spin}deg`,
              }}
            />
          ))}
        </div>

        <div className="h-28" style={{ background: `radial-gradient(ellipse at 50% 0%, color-mix(in srgb, ${v.color} 45%, transparent), transparent 70%)` }} />
        <div className="relative -mt-16 px-6 pb-6 text-center">
          <div
            className="mx-auto grid size-20 place-items-center rounded-full border-4 border-panel text-4xl shadow-lg"
            style={{ background: `color-mix(in srgb, ${v.color} 22%, var(--color-panel))` }}
            aria-hidden
          >
            {v.emoji}
          </div>
          <p className="mt-4 text-xs font-semibold tracking-widest uppercase" style={{ color: v.color }}>
            Congratulations
          </p>
          <h2 id="welcome-title" className="mt-1 text-2xl font-semibold tracking-tight text-fg">
            {v.title(firstName(name))}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{v.subtitle(college && college !== '—' ? college : '')}</p>

          <ul className="mt-5 space-y-2 text-left">
            {v.steps.map(([Icon, text], i) => (
              <li key={text} className="flex items-center gap-3 rounded-xl border border-line bg-raised px-3.5 py-2.5 text-sm text-fg">
                <span className="grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold" style={{ background: `color-mix(in srgb, ${v.color} 18%, transparent)`, color: v.color }}>
                  {i + 1}
                </span>
                <span className="flex-1">{text}</span>
                <Icon className="size-4 shrink-0 text-faint" />
              </li>
            ))}
          </ul>

          <button
            ref={btn}
            onClick={onClose}
            className="mt-6 h-11 w-full cursor-pointer rounded-xl text-sm font-semibold text-white shadow-lg transition-transform outline-none hover:scale-[1.01] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-panel active:scale-[0.99]"
            style={{ background: `color-mix(in srgb, ${v.color} 80%, #000)` }}
          >
            {v.cta}
          </button>
        </div>
      </div>
    </div>
  )
}

export const welcomeKey = (uid: string) => `medflicks-tracker-welcomed-${uid}`
