/**
 * Amanat logo — the letter "A" drawn as a pointed arch, with a gold ingot as
 * its crossbar: the gold is held inside the trust. No background box.
 *
 *  - tone "light": soft navy letter, for light backgrounds
 *  - tone "dark":  warm ivory letter, for navy backgrounds (sidebar, hero)
 */
export const LETTER_A = 'M13.5 55 29 12.6c1-2.7 5-2.7 6 0L50.5 55'
export const INGOT = 'M23.2 33h17.6l3.6 10H19.6Z'
export const INGOT_TOP = 'M23.2 33h17.6l-1.1 3.2H24.3Z'

export const LOGO_COLORS = {
  navy: '#2E4A6E',
  ivory: '#F3EBDD',
  gold: '#D4AF6A',
  goldLight: '#EBD3A1',
}

export function AmanatLogo({
  size = 36,
  tone = 'light',
  className,
}: {
  size?: number
  tone?: 'light' | 'dark'
  className?: string
}) {
  const ink = tone === 'dark' ? LOGO_COLORS.ivory : LOGO_COLORS.navy
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Amanat">
      <path d={LETTER_A} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d={INGOT} fill={LOGO_COLORS.gold} />
      <path d={INGOT_TOP} fill={LOGO_COLORS.goldLight} />
    </svg>
  )
}

/** Thin-line version used as a faint watermark behind pages. */
export function AmanatLogoOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d={LETTER_A} strokeWidth="0.8" />
      <path d="M18 55 31.2 18.9M46 55 32.8 18.9" strokeWidth="0.35" strokeDasharray="1 1.4" />
      <path d={INGOT} strokeWidth="0.6" />
      <path d={INGOT_TOP} strokeWidth="0.4" />
    </svg>
  )
}
