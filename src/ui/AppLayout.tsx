import { NavLink, Outlet } from 'react-router'
import { ChartColumn, Shirt, ShoppingBag, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { t, type TKey } from '../i18n'

const TABS: { to: string; label: TKey; icon: LucideIcon }[] = [
  { to: '/', label: 'nav.today', icon: Sun },
  { to: '/wardrobe', label: 'nav.wardrobe', icon: Shirt },
  { to: '/before-you-buy', label: 'nav.beforeYouBuy', icon: ShoppingBag },
  { to: '/stats', label: 'nav.stats', icon: ChartColumn },
]

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <main className="flex-1 pb-28">
        <Outlet />
      </main>
      <nav
        aria-label={t('nav.main')}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      >
        <ul className="pointer-events-auto mx-auto flex max-w-lg items-stretch gap-0.5 rounded-[28px] border border-ink/[0.08] bg-card/94 p-1.5 shadow-[var(--shadow-dock)] backdrop-blur-md">
          {TABS.map(({ to, label, icon: Icon }) => (
            <li key={to} className="min-w-0 flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `relative flex h-full min-h-[54px] flex-col items-center justify-center gap-1 rounded-[22px] px-0.5 pt-1.5 pb-2.5 text-[10.5px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.95] ${
                    isActive ? 'bg-mak-soft/85 text-mak' : 'text-muted hover:bg-sand/70 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={isActive ? 2.4 : 1.85} className="shrink-0" aria-hidden="true" />
                    <span className="max-w-full truncate text-center leading-none">{t(label)}</span>
                    {isActive && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-mak" aria-hidden="true" />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
