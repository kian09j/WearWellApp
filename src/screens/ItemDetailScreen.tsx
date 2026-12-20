import { useMemo, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Heart, Pencil, Tag, Trash2 } from 'lucide-react'
import { deleteItem, restoreItem, updateItem, useItem, useWears } from '../data'
import { isAllYear } from '../domain/dates'
import { buildWearIndex, wearStat } from '../domain/wearStats'
import { formatDate, formatMoney, t } from '../i18n'
import { Button } from '../ui/Button'
import { ColourDot, ItemThumb } from '../ui/ItemThumb'
import { TopBar, useBack } from '../ui/TopBar'
import { useToast } from '../ui/Toast'
import { useToday } from '../ui/useToday'
import { CpwCard } from './CpwCard'
import { NudgeCard } from './NudgeCard'
import { useNudges } from './useNudges'
import { WearHistory } from './WearHistory'
import { WishlistPanel } from './WishlistPanel'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-thread py-3 last:border-b-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

export function ItemDetailScreen() {
  const { id } = useParams()
  const item = useItem(id)
  const wears = useWears()
  const back = useBack(item?.kind === 'wishlist' ? '/before-you-buy' : '/wardrobe')
  const toast = useToast()
  const today = useToday()
  const nudge = useNudges()?.byItem.get(id ?? '')

  const stat = useMemo(() => (id ? wearStat(buildWearIndex(wears ?? [], item ? [item] : []), id) : undefined), [wears, id, item])

  if (item === undefined) return null
  if (item === null) {
    return (
      <>
        <TopBar onBack={back} />
        <div className="mx-auto max-w-lg px-4 py-12 text-center">
          <p className="text-muted">{t('item.notFound')}</p>
          <Link to="/wardrobe" className="mt-4 inline-block font-semibold text-mak underline underline-offset-4">
            {t('item.backToWardrobe')}
          </Link>
        </div>
      </>
    )
  }

  const remove = async () => {
    await deleteItem(item.id)
    back()
    toast(t('item.deleted', { name: item.name }), { label: t('common.undo'), onClick: () => void restoreItem(item.id) })
  }

  const seasons = isAllYear(item.seasons) ? t('seasons.allYear') : item.seasons.map((s) => t(`seasons.${s}`)).join(', ')

  return (
    <>
      <TopBar
        onBack={back}
        actions={
          <>
            <button
              type="button"
              aria-pressed={item.favourite}
              aria-label={item.favourite ? t('item.removeFromFavourites') : t('item.addToFavourites')}
              onClick={() => void updateItem(item.id, { favourite: !item.favourite })}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ink/[0.08] bg-card shadow-2xs transition-[background-color,transform] hover:bg-sand/60 active:scale-95 ${
                item.favourite ? 'text-mak' : 'text-ink/70'
              }`}
            >
              <Heart size={19} fill={item.favourite ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
            <Link
              to={`/item/${item.id}/edit`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-card shadow-soft transition-[background-color,transform] hover:bg-ink/85 active:scale-[0.97]"
            >
              <Pencil size={14} aria-hidden="true" />
              {t('common.edit')}
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-lg px-4 pt-2 pb-10">
        <div className="card-soft mx-auto aspect-[4/5] max-h-[50dvh] p-2.5">
          <div className="h-full w-full overflow-hidden rounded-[16px] bg-sand/50">
            <ItemThumb item={item} fit="contain" iconSize={96} />
          </div>
        </div>

        <h2 className="mt-5 text-[2rem] leading-[1.06]">{item.name}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-ink/[0.07] bg-card px-3 py-1 text-[13px] font-semibold text-ink/80 shadow-2xs">
            {t(`categories.${item.category}`)}
          </span>
          {item.colour && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.07] bg-card px-3 py-1 text-[13px] font-semibold text-ink/80 shadow-2xs">
              <ColourDot item={item} size={12} />
              {t(`colours.${item.colour}`)}
            </span>
          )}
          {item.kind === 'wishlist' && (
            <span className="inline-flex items-center rounded-full bg-tint-bez px-3 py-1 text-[13px] font-semibold text-ink">
              {t('wishlist.badge')}
            </span>
          )}
        </div>

        {item.placeholder && item.kind === 'owned' && (
          <div className="card-stitched mt-5 rounded-[22px] bg-tint-maslo p-5">
            <p className="text-[15px] text-ink/85">{t('item.placeholderHint')}</p>
            <Link
              to={`/item/${item.id}/edit`}
              className="mt-3 inline-flex min-h-11 items-center rounded-full border border-ink/10 bg-card px-5 text-[14px] font-semibold shadow-soft transition-transform active:scale-[0.98]"
            >
              {t('item.addDetails')}
            </Link>
          </div>
        )}

        {item.kind === 'wishlist' && <WishlistPanel item={item} />}

        {item.kind === 'owned' && <CpwCard item={item} wears={stat?.count ?? 0} lastWorn={stat?.last} />}

        {nudge && !nudge.snoozed && (
          <div className="mt-5">
            <NudgeCard nudge={nudge} today={today} showThumb={false} />
          </div>
        )}

        <dl className="card-soft mt-5 px-5 py-1 text-[15px]">
          {item.kind === 'wishlist' && item.price && <Fact label={t('item.price')}>{formatMoney(item.price)}</Fact>}
          {item.purchaseDate && <Fact label={t('item.bought')}>{formatDate(item.purchaseDate)}</Fact>}
          {item.brand && <Fact label={t('item.brand')}>{item.brand}</Fact>}
          {item.size && <Fact label={t('item.size')}>{item.size}</Fact>}
          {item.condition && <Fact label={t('item.condition')}>{t(`conditions.${item.condition}`)}</Fact>}
          <Fact label={t('item.seasons')}>{seasons}</Fact>
          {item.kind === 'owned' && <Fact label={t('item.status')}>{t(`statuses.${item.status}`)}</Fact>}
          {item.status === 'sold' && item.sale && (
            <Fact label={t('item.sold')}>{t('item.soldFor', { amount: formatMoney(item.sale), date: formatDate(item.sale.date, 'dayMonth') })}</Fact>
          )}
        </dl>

        {item.kind === 'owned' && item.status !== 'donated' && (
          <Link
            to={`/item/${item.id}/sell`}
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-ink/12 bg-card text-[15px] font-semibold shadow-soft transition-[border-color,transform] hover:border-ink/30 active:scale-[0.98]"
          >
            <Tag size={17} aria-hidden="true" />
            {t('item.sellOnVinted')}
          </Link>
        )}

        {item.kind === 'owned' && <WearHistory itemId={item.id} wears={wears ?? []} priorWears={item.priorWears} />}

        {item.notes && (
          <section className="mt-5">
            <h3 className="label-caps mb-2 px-1">{t('item.notes')}</h3>
            <p className="card-soft whitespace-pre-line px-5 py-4 text-[15px] leading-relaxed">{item.notes}</p>
          </section>
        )}

        {item.kind === 'owned' && (
          <Button variant="quiet" className="mt-8 text-muted" icon={<Trash2 size={17} aria-hidden="true" />} onClick={remove}>
            {t('item.delete')}
          </Button>
        )}
      </div>
    </>
  )
}
