import type { CategoryId } from '../domain/types'

// Tactile 3D studio-lit miniature garment icons, one per category, matching the Ubieranka 3D
// visual style by Polska Picks. They stand in for a photo and anchor category pickers cleanly.

interface CategoryIconProps {
  category: CategoryId
  size?: number
  /** Kept for compatibility with earlier stroke icon callers; unused by the 3D assets. */
  strokeWidth?: number
  className?: string
}

export function CategoryIcon({ category, size = 24, className = '' }: CategoryIconProps) {
  return (
    <img
      src={`/icons/categories/${category}.webp`}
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
