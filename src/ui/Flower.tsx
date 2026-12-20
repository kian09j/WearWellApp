// Botanical ornaments and brand mark shared with polskapicks.com. Decorative only.

export type FlowerVariant = 'poppy' | 'cornflower' | 'sun'

interface FlowerProps {
  size?: number | string
  variant?: FlowerVariant
  /** Legacy colour hint mapped to the matching 3D Polish meadow flower. */
  petal?: string
  inner?: string
  center?: string
  className?: string
}

const FLOWER_SRC: Record<FlowerVariant, string> = {
  poppy: '/icons/ui/flower-poppy.webp',
  cornflower: '/icons/ui/flower-cornflower.webp',
  sun: '/icons/ui/flower-sun.webp',
}

function resolveVariant(variant: FlowerVariant | undefined, petal: string | undefined): FlowerVariant {
  if (variant) return variant
  if (petal?.includes('chaber')) return 'cornflower'
  if (petal?.includes('slonecznik')) return 'sun'
  return 'poppy'
}

/** Tactile 3D miniature Polish meadow flower (poppy, cornflower, or golden blossom). */
export function Flower({ size = 48, variant, petal, className = '' }: FlowerProps) {
  const kind = resolveVariant(variant, petal)
  return (
    <img
      src={FLOWER_SRC[kind]}
      alt=""
      width={typeof size === 'number' ? size : undefined}
      height={typeof size === 'number' ? size : undefined}
      draggable={false}
      decoding="async"
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`pointer-events-none inline-block shrink-0 object-contain select-none drop-shadow-[0_3px_5px_rgba(24,26,32,0.14)] ${className}`}
    />
  )
}

const STAMENS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * Math.PI) / 6
  return {
    cx: +(50 + 17.5 * Math.cos(angle)).toFixed(2),
    cy: +(50 + 17.5 * Math.sin(angle)).toFixed(2),
  }
})

const CROWN_ANGLES = [0, 30, 60, 90, 120, 150] as const

/** The four-petal Polish wild poppy emblem matching the polskapicks.com wordmark. */
export function PoppyMark({ size = '0.74em', className = '' }: { size?: number | string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <g transform="rotate(-14 50 50)">
        {[
          { rot: 0, fill: 'var(--color-mak-strong)' },
          { rot: 90, fill: 'var(--color-mak-strong)' },
          { rot: 270, fill: 'var(--color-mak)' },
          { rot: 180, fill: 'var(--color-mak)' },
        ].map(({ rot, fill }) => (
          <g key={rot} transform={`rotate(${rot} 50 50)`}>
            <path d="M50 50 C30 48 14 30 24 13 C31 2 44 5 50 10 C56 5 69 2 76 13 C86 30 70 48 50 50 Z" fill={fill} />
            <path
              d="M50 42 C47 32 42 23 36 17 M50 42 C53 32 58 23 64 17"
              stroke="var(--color-ink)"
              strokeOpacity="0.14"
              strokeWidth="1.4"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      <circle cx="50" cy="50" r="13" fill="var(--color-ink)" />
      {STAMENS.map(({ cx, cy }, i) => (
        <circle key={i} cx={cx} cy={cy} r="2.3" fill="var(--color-ink)" />
      ))}
      <circle cx="50" cy="50" r="6.5" fill="#90a375" />
      {CROWN_ANGLES.map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="44.5"
          x2="50"
          y2="55.5"
          stroke="var(--color-ink)"
          strokeWidth="1.3"
          strokeLinecap="round"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
    </svg>
  )
}

/** wear [poppy] well, matching the exact typography and wild poppy of polska [poppy] picks. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="WearWell"
      className={`group inline-flex items-center font-display tracking-[-0.03em] text-ink ${className}`}
      style={{
        fontWeight: 500,
        fontOpticalSizing: 'auto',
        fontVariationSettings: "'SOFT' 100, 'WONK' 0",
      }}
    >
      wear
      <PoppyMark size="0.76em" className="mx-[0.08em] -translate-y-[0.02em] transition-transform duration-500 group-hover:rotate-90" />
      well
    </span>
  )
}

/** A four-point folk star used for gentle highlights and streaks. */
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
