import { Link, useNavigate } from 'react-router'
import { BackupError, loadSampleData, parseBackup, restoreBackup, updateSettings, useSettings } from '../data'
import { CURRENCIES, isCurrencyCode } from '../domain/money'
import { t, type TKey } from '../i18n'
import { pickFile } from '../platform/files'
import { Button } from '../ui/Button'
import { Flower, WardrobeRail, Wordmark } from '../ui/Flower'
import { useToast } from '../ui/Toast'
import { UiIcon, type UiIconName } from '../ui/UiIcon'

const POINTS: { key: TKey; icon: UiIconName; tint: string }[] = [
  { key: 'welcome.point1', icon: 'today', tint: 'bg-tint-maslo' },
  { key: 'welcome.point2', icon: 'stats', tint: 'bg-tint-niebo' },
  { key: 'welcome.point3', icon: 'buy', tint: 'bg-mak-soft/80' },
]

export function WelcomeScreen() {
  const settings = useSettings()
  const navigate = useNavigate()
  const toast = useToast()

  const exploreSample = async () => {
    await loadSampleData()
    navigate('/', { replace: true })
  }

  const startEmpty = async () => {
    await updateSettings({ onboarded: true })
    navigate('/wardrobe', { replace: true })
  }

  // a new phone, or the Home Screen app on iPhone (which starts with its own empty storage)
  const restore = async () => {
    const file = await pickFile('.json,application/json')
    if (!file) return
    try {
      await restoreBackup(parseBackup(await file.text()))
    } catch (err) {
      if (!(err instanceof BackupError)) console.error(err)
      toast(t('settings.importFailed'))
      return
    }
    toast(t('settings.imported'))
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pt-safe pb-safe">
      <div className="relative flex-1 pt-7">
        <div className="flex items-center justify-between">
          <Wordmark className="text-[1.75rem]" />
          <div className="pointer-events-none flex items-center gap-1" aria-hidden="true">
            <Flower size={26} className="animate-float" petal="var(--color-chaber)" inner="var(--color-card)" />
            <Flower size={34} className="animate-sway" />
          </div>
        </div>

        <div
          className="card-soft card-stitched mt-5 overflow-hidden px-5 py-4"
          style={{
            background: 'radial-gradient(75% 70% at 50% 45%, #ffffff 0%, #fcf6f7 60%, #f5eff8 100%)',
          }}
        >
          <WardrobeRail className="mx-auto w-full max-w-[235px]" />
        </div>

        <h1 className="mt-6 text-[2.5rem] leading-[1.03]">
          {t('welcome.title')} <span className="wonk text-mak">{t('welcome.titleAccent')}</span>
        </h1>

        <ul className="card-soft mt-5 divide-y divide-thread/80 px-4 py-1">
          {POINTS.map(({ key, icon, tint }) => (
            <li key={key} className="flex items-center gap-3.5 py-3 text-[15.5px] leading-snug">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tint} ring-1 ring-ink/[0.05]`} aria-hidden="true">
                <UiIcon name={icon} size={26} />
              </span>
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2 pt-6 pb-6">
        <label className="mb-1.5 flex items-center justify-center gap-2 text-[14px] text-muted">
          {t('welcome.currency')}
          <select
            value={settings?.currency ?? 'PLN'}
            onChange={(e) => isCurrencyCode(e.target.value) && void updateSettings({ currency: e.target.value })}
            className="min-h-10 rounded-full border border-ink/15 bg-card px-3.5 font-semibold text-ink shadow-soft"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <Link
          to="/welcome/count"
          className="inline-flex min-h-13 items-center justify-center rounded-full bg-mak px-6 text-[16px] font-semibold text-card shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_12px_24px_-12px_rgb(201_59_75/0.75)] transition-[background-color,transform] hover:bg-mak-strong active:scale-[0.98]"
        >
          {t('welcome.start')}
        </Link>
        <Button variant="ghost" onClick={exploreSample}>
          {t('welcome.sample')}
        </Button>
        <Button variant="quiet" onClick={startEmpty}>
          {t('welcome.empty')}
        </Button>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13.5px]">
          <Link to="/scan" className="min-h-10 inline-flex items-center font-semibold text-ink/75 underline decoration-ink/25 underline-offset-4 hover:text-ink">
            {t('scan.entryWelcome')}
          </Link>
          <Link to="/import" className="min-h-10 inline-flex items-center font-semibold text-ink/75 underline decoration-ink/25 underline-offset-4 hover:text-ink">
            {t('welcome.importCsv')}
          </Link>
          <button
            type="button"
            onClick={() => void restore()}
            className="min-h-10 inline-flex cursor-pointer items-center font-semibold text-ink/75 underline decoration-ink/25 underline-offset-4 hover:text-ink"
          >
            {t('welcome.restoreBackup')}
          </button>
        </div>
        <p className="mt-1 text-center text-[13px] text-muted">{t('welcome.privacy')}</p>
      </div>
    </div>
  )
}
