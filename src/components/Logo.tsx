import { useTheme } from '../context/theme'

/** MedFlicks mark: white + red on dark, black + red on light. */
export function Logo({ className, alt = 'MedFlicks' }: { className?: string; alt?: string }) {
  const theme = useTheme()
  return <img src={theme === 'light' ? '/logo-mark-dark.png' : '/logo-mark.png'} data-logo alt={alt} className={className} />
}
