// Paper-cut (wycinanka) ornaments shared with polskapicks.com. Decorative only.

interface FlowerProps {
  size?: number | string
  petal?: string
  inner?: string
  center?: string
  className?: string
}

/** Łowicz-style rosette: the WearWell mark. */
export function Flower({
  size = 48,
  petal = 'var(--color-mak)',
  inner = 'var(--color-roz)',
  center = 'var(--color-slonecznik)',
  className,
}: FlowerProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cx="50" cy="23" rx="11.5" ry="22" fill={petal} transform={`rotate(${i * 45} 50 50)`} />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={`i${i}`} cx="50" cy="34" rx="5" ry="9" fill={inner} transform={`rotate(${i * 45 + 22.5} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="12" fill={center} />
      <circle cx="50" cy="50" r="4.5" fill={petal} />
    </svg>
  )
}

/** wear [rosette] well, in the same style as the polska [poppy] picks wordmark. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="WearWell"
      className={`inline-flex items-center font-display tracking-[-0.03em] ${className}`}
      style={{ fontWeight: 500 }}
    >
      wear
      <Flower size="0.74em" className="mx-[0.08em]" />
      well
    </span>
  )
}

/** A four-point folk paper-cut star used for gentle highlights and streaks. */
export function SparkleStar({
  size = 18,
  color = 'var(--color-slonecznik)',
  className,
}: {
  size?: number | string
  color?: string
  className?: string
}) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <path d="M12 1.5C13 7.5 16.5 11 22.5 12C16.5 13 13 16.5 12 22.5C11 16.5 7.5 13 1.5 12C7.5 11 11 7.5 12 1.5Z" fill={color} />
    </svg>
  )
}

/** A delicate clover sprig for value and sustainability highlights. */
export function MeadowSprig({
  size = 24,
  color = 'var(--color-koniczyna)',
  accent = 'var(--color-slonecznik)',
  className,
}: {
  size?: number | string
  color?: string
  accent?: string
  className?: string
}) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} fill="none" className={className} aria-hidden="true">
      <path d="M18 31C18 24 18 19 18 14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="12" cy="14" rx="5.5" ry="3.8" transform="rotate(-32 12 14)" fill={color} />
      <ellipse cx="24" cy="14" rx="5.5" ry="3.8" transform="rotate(32 24 14)" fill={color} />
      <ellipse cx="18" cy="9" rx="4" ry="5.5" fill={color} />
      <circle cx="18" cy="15.5" r="2.2" fill={accent} />
    </svg>
  )
}

/** Playful mini boutique rail illustration for onboarding and empty wardrobe moments. */
export function WardrobeRail({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 124" className={className} fill="none" aria-hidden="true">
      {/* airy pastel studio aura */}
      <ellipse cx="140" cy="70" rx="118" ry="42" fill="var(--color-tint-niebo)" opacity="0.85" />
      <ellipse cx="204" cy="64" rx="54" ry="32" fill="var(--color-tint-roz)" opacity="0.75" />
      <ellipse cx="76" cy="74" rx="56" ry="30" fill="var(--color-tint-mieta)" opacity="0.8" />

      {/* sleek studio rail */}
      <line x1="28" y1="24" x2="252" y2="24" stroke="var(--color-ink)" strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
      <circle cx="28" cy="24" r="3.6" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="1.6" />
      <circle cx="252" cy="24" r="3.6" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="1.6" />

      {/* hanger 1 + eucalyptus knit jumper */}
      <path d="M74 24v7m0 0c0-2 3-2 3 0l-14 9h28l-14-9" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.68" />
      <path
        d="M55 40 42 54l8 7 7-7v34h34V54l7 7 8-7-13-14c-3 4-9 6-19 6s-16-2-19-6Z"
        fill="var(--color-koniczyna)"
        stroke="var(--color-ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="57" y1="78" x2="91" y2="78" stroke="var(--color-card)" strokeWidth="1.8" strokeDasharray="3 4" strokeLinecap="round" opacity="0.75" />

      {/* hanger 2 + rose-crimson midi dress */}
      <path d="M140 24v8m0 0c0-2 3-2 3 0l-13 8h26l-13-8" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.68" />
      <path
        d="M126 40h28l4 18 11 42H111l11-42 4-18Z"
        fill="var(--color-mak)"
        stroke="var(--color-ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M122 58h36" stroke="var(--color-card)" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <circle cx="140" cy="58" r="2.6" fill="var(--color-slonecznik)" />

      {/* hanger 3 + periwinkle shirt jacket */}
      <path d="M206 24v7m0 0c0-2 3-2 3 0l-14 9h28l-14-9" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.68" />
      <path
        d="M189 40 178 52l7 7 6-6v35h30V53l6 6 7-7-11-12-17 7-17-7Z"
        fill="var(--color-chaber)"
        stroke="var(--color-ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="206" y1="47" x2="206" y2="88" stroke="var(--color-card)" strokeWidth="1.6" opacity="0.85" />
      <circle cx="201" cy="60" r="1.6" fill="var(--color-card)" />
      <circle cx="201" cy="70" r="1.6" fill="var(--color-card)" />

      {/* delicate studio sparkles */}
      <path d="M36 92c1 4 3 6 7 7-4 1-6 3-7 7-1-4-3-6-7-7 4-1 6-3 7-7Z" fill="var(--color-slonecznik)" />
      <path d="M245 86c.8 3 2.2 4.5 5 5.2-2.8.7-4.2 2.2-5 5.2-.8-3-2.2-4.5-5-5.2 2.8-.7 4.2-2.2 5-5.2Z" fill="var(--color-mak)" />
      <circle cx="236" cy="42" r="3" fill="var(--color-bez)" />
      <circle cx="44" cy="40" r="2.6" fill="var(--color-roz)" />
    </svg>
  )
}
