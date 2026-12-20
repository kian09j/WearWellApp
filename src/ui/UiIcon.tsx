// Tactile 3D studio-lit miniature icons for navigation tabs and core wardrobe actions,
// matching the Ubieranka 3D visual language by Polska Picks.

export type UiIconName = 'today' | 'wardrobe' | 'buy' | 'stats' | 'outfits' | 'scan' | 'count' | 'all'

const SRC: Record<UiIconName, string> = {
  today: '/icons/ui/today.webp',
  wardrobe: '/icons/ui/wardrobe.webp',
  buy: '/icons/ui/buy.webp',
  stats: '/icons/ui/stats.webp',
  outfits: '/icons/ui/outfits.webp',
  scan: '/icons/ui/scan.webp',
  count: '/icons/ui/count.webp',
  all: '/icons/categories/other.webp',
}

interface UiIconProps {
  name: UiIconName
  size?: number
  className?: string
}

export function UiIcon({ name, size = 24, className = '' }: UiIconProps) {
  return (
    <img
      src={SRC[name]}
      alt=""
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`pointer-events-none shrink-0 object-contain select-none drop-shadow-[0_2px_3px_rgba(24,26,32,0.14)] ${className}`}
    />
  )
}
