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

/** Playful 3D miniature boutique wardrobe rail illustration for onboarding and empty states. */
export function WardrobeRail({ className = '' }: { className?: string }) {
  return (
    <img
      src="/icons/ui/wardrobe-rail.webp"
      alt=""
      width={720}
      height={613}
      draggable={false}
      decoding="async"
      aria-hidden="true"
      className={`pointer-events-none h-auto select-none object-contain drop-shadow-[0_10px_18px_rgba(24,26,32,0.10)] ${className}`}
    />
  )
}
