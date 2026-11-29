import { useEffect, type RefObject } from 'react'

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(el.type))

/**
 * Publishes the app's chrome sizes as CSS variables so full-screen views (the chat) can fit exactly:
 *   --app-top     height of the sticky header
 *   --app-bottom  height of the phone tab bar (0 when hidden)
 *   --kb          how much of the page the on-screen keyboard covers (iPhone overlays it; Android resizes)
 * and sets <html data-kb="open"> while typing on a touch screen, which hides the tab bar.
 */
export function useAppChrome(header: RefObject<HTMLElement | null>, nav: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = document.documentElement
    const setPx = (k: string, v: number) => root.style.setProperty(k, `${Math.max(0, Math.round(v))}px`)
    const measure = () => {
      setPx('--app-top', header.current?.offsetHeight ?? 0)
      setPx('--app-bottom', nav.current?.offsetHeight ?? 0)
    }
    const ro = new ResizeObserver(measure)
    if (header.current) ro.observe(header.current)
    if (nav.current) ro.observe(nav.current)
    measure()

    const vv = window.visualViewport
    const onViewport = () => vv && setPx('--kb', window.innerHeight - vv.height - vv.offsetTop)
    vv?.addEventListener('resize', onViewport)
    vv?.addEventListener('scroll', onViewport)
    onViewport()

    const coarse = window.matchMedia('(pointer: coarse)')
    const onFocusIn = (e: FocusEvent) => {
      if (coarse.matches && isTyping(e.target)) root.dataset.kb = 'open'
    }
    let t: ReturnType<typeof setTimeout> | undefined
    const onFocusOut = () => {
      clearTimeout(t)
      t = setTimeout(() => !isTyping(document.activeElement) && delete root.dataset.kb, 60)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)

    return () => {
      ro.disconnect()
      vv?.removeEventListener('resize', onViewport)
      vv?.removeEventListener('scroll', onViewport)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      clearTimeout(t)
      delete root.dataset.kb
    }
  }, [header, nav])
}
