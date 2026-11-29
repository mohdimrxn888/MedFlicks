import { useSyncExternalStore } from 'react'

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Phone-sized screen (iPhone 13 Pro is 390px wide). */
export const usePhone = () => useMedia('(max-width: 639px)')
/** Below the desktop layout: bottom tab bar instead of top tabs. */
export const useCompact = () => useMedia('(max-width: 1023px)')
/** Touch screen (no mouse): don't pop the keyboard open by auto-focusing fields. */
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches
