import { Moon, Sun } from 'lucide-react'
import { cx } from '../components/ui'
import { useSyncExternalStore } from 'react'

type Theme = 'dark' | 'light'
const KEY = 'medflicks-tracker-theme'

const read = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
const listeners = new Set<() => void>()

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  localStorage.setItem(KEY, t)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f4f4f7' : '#070708')
  listeners.forEach((l) => l())
}

export function useTheme() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => 'dark' as Theme,
  )
}

/** One button: shows a sun in dark mode (switch to light) and a moon in light mode. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      onClick={() => setTheme(next)}
      className={cx('grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-panel text-muted transition-colors hover:bg-raised hover:text-fg', className)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  )
}
