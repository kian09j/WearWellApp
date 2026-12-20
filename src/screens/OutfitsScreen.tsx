import { Link } from 'react-router'
import { Camera, ChevronRight, Plus } from 'lucide-react'
import { useItems, useOutfits } from '../data'
import { t } from '../i18n'
import { Flower } from '../ui/Flower'
import { ItemThumb } from '../ui/ItemThumb'
import { TopBar, useBack } from '../ui/TopBar'

export function OutfitsScreen() {
  const outfits = useOutfits()
  const items = useItems()
  const back = useBack('/')
  const byId = new Map((items ?? []).map((i) => [i.id, i]))

  return (
    <>
      <TopBar
        title={t('outfits.title')}
        onBack={back}
        actions={
          <Link
            to="/outfits/new"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-card shadow-soft transition-[background-color,transform] hover:bg-ink/85 active:scale-[0.97]"
          >
            <Plus size={15} aria-hidden="true" />
            {t('outfits.newTitle')}
          </Link>
        }
      />
      <div className="mx-auto max-w-lg px-4 pt-2 pb-10">
        <p className="mb-4 text-muted">{t('outfits.intro')}</p>
        <Link
          to="/scan?mode=outfit"
          className="mb-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-chaber/20 bg-tint-niebo px-4 text-[14.5px] font-semibold text-chaber-ink shadow-2xs transition-[background-color,transform] hover:bg-tint-niebo/80 active:scale-[0.98]"
        >
          <Camera size={18} aria-hidden="true" />
          {t('scan.entryOutfit')}
        </Link>
        {outfits && outfits.length === 0 && (
          <div className="card-soft card-stitched flex flex-col items-center px-6 py-10 text-center">
            <Flower size={44} petal="var(--color-chaber)" inner="var(--color-card)" />
            <p className="mt-4 max-w-xs text-muted">{t('outfits.empty')}</p>
          </div>
        )}
        <ul className="flex flex-col gap-3">
          {outfits?.map((o) => {
            const pieces = o.itemIds.map((id) => byId.get(id)).filter((i) => i !== undefined)
            return (
              <li key={o.id}>
                <Link
                  to={`/outfits/${o.id}`}
                  className="card-soft flex items-center gap-4 p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99]"
                >
                  <div className="flex -space-x-3" aria-hidden="true">
                    {pieces.slice(0, 4).map((item) => (
                      <span key={item.id} className="h-12 w-12 overflow-hidden rounded-full border border-ink/[0.06] bg-card shadow-2xs ring-2 ring-card">
                        <ItemThumb item={item} iconSize={22} />
                      </span>
                    ))}
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{o.name}</span>
                    <span className="block text-[13.5px] text-muted">{t('common.pieces', { count: pieces.length })}</span>
                  </span>
                  <ChevronRight size={20} className="text-ink/35" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
