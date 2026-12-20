import { useId } from 'react'
import type { CategoryId } from '../domain/types'
import { CATEGORIES } from '../domain/categories'
import { t } from '../i18n'
import { CategoryIcon } from './CategoryIcon'

/** A compact, horizontally scrolling single choice of category (radio buttons underneath). */
export function CategoryChips({ value, onChange, label }: { value?: CategoryId; onChange: (c: CategoryId) => void; label: string }) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {CATEGORIES.map(({ id }) => (
          <label key={id} className="relative shrink-0 cursor-pointer">
            <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} className="peer sr-only" />
            <span className="flex min-h-10 items-center gap-2 rounded-full border border-ink/12 bg-card py-1 pr-3.5 pl-2.5 text-[13.5px] font-semibold whitespace-nowrap text-ink/85 shadow-2xs transition-[background-color,border-color,color,box-shadow,transform] active:scale-[0.97] peer-checked:border-mak peer-checked:bg-mak-soft peer-checked:text-mak peer-checked:shadow-[0_3px_10px_rgba(201,59,75,0.14)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mak">
              <CategoryIcon category={id} size={22} />
              {t(`categories.${id}`)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
