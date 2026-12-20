import { Check } from 'lucide-react'
import type { Item } from '../domain/types'
import { ItemThumb } from './ItemThumb'

interface LogTileProps {
  item: Item
  selected: boolean
  onToggle: () => void
}

/** A square piece you tap to mark as worn (Today) or picked (outfit editor). A toggle button. */
export function LogTile({ item, selected, onToggle }: LogTileProps) {
  return (
    <button type="button" aria-pressed={selected} onClick={onToggle} className="group block w-full cursor-pointer rounded-[22px] text-left">
      <span
        className={`relative block aspect-square overflow-hidden rounded-[22px] bg-card p-1.5 shadow-soft transition-[box-shadow,transform] duration-150 group-hover:-translate-y-0.5 group-hover:shadow-lift group-active:scale-[0.96] ${
          selected ? 'ring-[2.5px] ring-koniczyna' : 'ring-1 ring-ink/[0.07]'
        }`}
      >
        <span className="relative block h-full w-full overflow-hidden rounded-[16px]">
          <ItemThumb item={item} iconSize={50} />
          {selected && <span className="absolute inset-0 bg-koniczyna/12" aria-hidden="true" />}
        </span>
        {selected && (
          <span
            className="animate-pop absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-koniczyna text-card shadow-sm"
            aria-hidden="true"
          >
            <Check size={14} strokeWidth={3.2} />
          </span>
        )}
      </span>
      <span
        className={`mt-1.5 block truncate px-1 text-[13px] leading-tight font-semibold transition-colors ${
          selected ? 'text-koniczyna-ink' : 'text-ink/85'
        }`}
      >
        {item.name}
      </span>
    </button>
  )
}
