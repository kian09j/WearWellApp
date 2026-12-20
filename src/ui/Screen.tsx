import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Settings } from 'lucide-react'
import { t } from '../i18n'
import { SparkleStar } from './Flower'

interface ScreenProps {
  title: ReactNode
  eyebrow?: ReactNode
  children: ReactNode
  /** Hide the settings shortcut (on the settings screen itself). */
  noSettings?: boolean
}

export function Screen({ title, eyebrow, children, noSettings }: ScreenProps) {
  return (
    <div className="mx-auto w-full max-w-lg px-4 pt-safe pb-8">
      <header className="flex items-start justify-between gap-3 pt-6 pb-5">
        <div className="min-w-0">
          {eyebrow && (
            <p className="label-caps mb-1.5 inline-flex items-center gap-1.5">
              <SparkleStar size={12} color="var(--color-mak)" />
              {eyebrow}
            </p>
          )}
          <h1 className="text-[2.15rem] leading-[1.04] text-ink">{title}</h1>
        </div>
        {!noSettings && (
          <Link
            to="/settings"
            aria-label={t('nav.settings')}
            className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/[0.08] bg-card/90 text-ink/75 shadow-soft transition-[background-color,color,transform] duration-150 hover:bg-card hover:text-ink active:scale-[0.95]"
          >
            <Settings size={20} className="transition-transform duration-300 group-hover:rotate-45" aria-hidden="true" />
          </Link>
        )}
      </header>
      {children}
    </div>
  )
}
