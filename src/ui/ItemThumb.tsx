import { Heart } from 'lucide-react'
import { Link } from 'react-router'
import type { Item } from '../domain/types'
import { colourDef } from '../domain/colours'
import { itemCpw } from '../domain/cpw'
import { usePhotoUrl } from '../data'
import { formatMoney, t } from '../i18n'
import { CategoryIcon } from './CategoryIcon'

/** Tinted background for photo-less pieces: a soft wash of the piece's colour. */
export function colourWash(item: Pick<Item, 'colour'>): string {
  const hex = item.colour ? colourDef(item.colour).hex : undefined
  return hex && hex.startsWith('#') ? `color-mix(in srgb, ${hex} 20%, var(--color-card))` : 'var(--color-sand)'
}

export function ColourDot({ item, size = 14, className = '' }: { item: Pick<Item, 'colour'>; size?: number; className?: string }) {
  if (!item.colour) return null
  return (
    <span
      className={`inline-block shrink-0 rounded-full ring-1 ring-ink/20 ${className}`}
      style={{ width: size, height: size, background: colourDef(item.colour).hex }}
      aria-hidden="true"
    />
  )
}

interface ItemThumbProps {
  item: Item
  iconSize?: number
  /** cover fills a tile; contain shows the whole photo (detail screen). */
  fit?: 'cover' | 'contain'
}

/** The piece's photo, or its 3D category miniature on a wash of its colour when there is none. */
export function ItemThumb({ item, iconSize = 58, fit = 'cover' }: ItemThumbProps) {
  const url = usePhotoUrl(item.photoId)
  if (url) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
        // shows through photos whose background was removed
        style={{ background: colourWash(item) }}
      />
    )
  }
  return (
    <div className="relative flex h-full w-full items-center justify-center p-2" style={{ background: colourWash(item) }}>
      <CategoryIcon
        category={item.category}
        size={iconSize}
        className="max-h-[82%] max-w-[82%] drop-shadow-[0_6px_10px_rgba(24,26,32,0.14)] transition-transform duration-150 group-hover:scale-105"
      />
    </div>
  )
}

export function ItemTile({ item, wears }: { item: Item; wears: number }) {
  const wearText = wears > 0 ? t('wardrobe.tileWears', { count: wears }) : t('common.notWornYet')
  const cpw = itemCpw(item, wears)
  const cpwText = cpw.kind === 'cpw' ? t('cpw.short', { amount: formatMoney(cpw.value) }) : undefined
  return (
    <Link
      to={`/item/${item.id}`}
      className="card-soft group block rounded-[24px] p-2 pb-3 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]"
      aria-label={[item.name, cpw.kind === 'cpw' ? `${formatMoney(cpw.value)} ${t('cpw.perWear')}` : undefined, wearText].filter(Boolean).join(', ')}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-sand/50">
        <ItemThumb item={item} />
        <ColourDot item={item} size={15} className="absolute top-2.5 right-2.5 shadow-xs ring-2 ring-card/90" />
        {item.favourite && (
          <span className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-card/95 text-mak shadow-xs">
            <Heart size={14} fill="currentColor" aria-hidden="true" />
          </span>
        )}
        {item.placeholder && <span className="hang-tag absolute bottom-2 left-2 !text-[11px]">{t('wardrobe.addDetails')}</span>}
      </div>
      <p className="mt-2.5 truncate px-1 text-[14.5px] leading-snug font-semibold text-ink">{item.name}</p>
      <p className="mt-0.5 truncate px-1 text-[12.5px] text-muted" aria-hidden="true">
        {cpwText ? (
          <>
            <span className="font-semibold text-koniczyna-ink">{cpwText}</span> · {wears}×
          </>
        ) : (
          wearText
        )}
      </p>
    </Link>
  )
}
