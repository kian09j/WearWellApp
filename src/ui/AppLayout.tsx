import { NavLink, Outlet } from 'react-router'
import { t, type TKey } from '../i18n'
import { UiIcon, type UiIconName } from './UiIcon'

const TABS: { to: string; label: TKey; icon: UiIconName }[] = [
  { to: '/', label: 'nav.today', icon: 'today' },
  { to: '/wardrobe', label: 'nav.wardrobe', icon: 'wardrobe' },
  { to: '/before-you-buy', label: 'nav.beforeYouBuy', icon: 'buy' },
  { to: '/stats', label: 'nav.stats', icon: 'stats' },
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
          {TABS.map(({ to, label, icon }) => (
            <li key={to} className="min-w-0 flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `group relative flex h-full min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-[22px] px-0.5 pt-1 pb-2.5 text-[10.5px] font-semibold transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.95] ${
                    isActive
                      ? 'bg-mak-soft/90 text-mak ring-1 ring-mak/25 shadow-[0_3px_10px_rgba(201,59,75,0.12)]'
                      : 'text-muted hover:bg-sand/70 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <UiIcon
                      name={icon}
                      size={26}
                      className={`transition-transform duration-150 ${
                        isActive ? 'scale-105' : 'opacity-85 group-hover:scale-105 group-hover:opacity-100'
                      }`}
                    />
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
