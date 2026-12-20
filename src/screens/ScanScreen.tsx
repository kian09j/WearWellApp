import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Camera, Eye, EyeOff, Image as ImageIcon, ImagePlus, Lightbulb, Link2, Plus, ScanSearch, Shirt, Sparkles, X } from 'lucide-react'
import type { CategoryId, ColourId, Item, Season } from '../domain/types'
import {
  addItems,
  deleteOutfit,
  logMany,
  saveOutfit,
  savePhoto,
  undoImport,
  unlogMany,
  updateSettings,
  useItems,
  useOutfits,
  useSettings,
  type NewItem,
  type NewPhoto,
} from '../data'
import { CATEGORIES, categoryDef } from '../domain/categories'
import { COLOURS } from '../domain/colours'
import { isAllYear, isDateKey } from '../domain/dates'
import { newId, nowIso } from '../domain/ids'
import { findWardrobeMatch, SCAN_MAX_PX, SCAN_SEASONS, scanItemName, type Confidence, type ScanBox, type ScanMode } from '../domain/scan'
import { t, type TKey } from '../i18n'
import { openExternal } from '../platform/external'
import { cropScanPhotos, ImageError, processImage } from '../platform/images'
import { ScanError, scanPhoto, type ScanErrorKind } from '../platform/scanApi'
import { Button } from '../ui/Button'
import { CategoryIcon } from '../ui/CategoryIcon'
import { Field, TextInput } from '../ui/fields'
import { Flower } from '../ui/Flower'
import { ColourDot, colourWash } from '../ui/ItemThumb'
import { Sheet } from '../ui/Sheet'
import { TopBar, useBack } from '../ui/TopBar'
import { useToast } from '../ui/Toast'
import { useToday } from '../ui/useToday'

type Source = 'camera' | 'library'

interface Row {
  key: string
  name: string
  category: CategoryId
  colour: ColourId | undefined
  seasons: Season[]
  confidence: Confidence | 'added'
  box?: ScanBox
  crop?: NewPhoto
  cropUrl?: string
  keepPhoto: boolean
  matchedItem?: Item
  useExisting: boolean
}

const WORKING: TKey[] = ['scan.working1', 'scan.working2', 'scan.working3', 'scan.working4']

const ERROR_TEXT: Record<ScanErrorKind | 'photo', TKey> = {
  offline: 'scan.errorOffline',
  notConfigured: 'scan.errorNotConfigured',
  limit: 'scan.errorLimit',
  busy: 'scan.errorBusy',
  tooLarge: 'scan.errorTooLarge',
  unreadable: 'scan.errorUnreadable',
  failed: 'scan.errorFailed',
  photo: 'scan.errorPhoto',
}

const select =
  'min-h-11 w-full min-w-0 rounded-xl border border-ink/18 bg-card px-2.5 text-[14.5px] transition-[border-color,box-shadow] focus:border-mak focus:ring-3 focus:ring-mak/15 focus:outline-none'

function toggleSeasonList(current: Season[], season: Season): Season[] {
  const base = isAllYear(current) ? [] : current
  const next = base.includes(season) ? base.filter((s) => s !== season) : [...base, season]
  return next.length === SCAN_SEASONS.length ? [] : SCAN_SEASONS.filter((s) => next.includes(s))
}

/** Photo of a shelf, rail or worn outfit -> Claude lists pieces with seasons and boxes -> cropped on device -> reviewed -> added. */
export function ScanScreen() {
  const settings = useSettings()
  const existingItems = useItems()
  const outfits = useOutfits()
  const today = useToday()
  const back = useBack('/wardrobe')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const camera = useRef<HTMLInputElement>(null)
  const library = useRef<HTMLInputElement>(null)
  const rowRefs = useRef(new Map<string, HTMLLIElement>())
  const cropUrlsRef = useRef<string[]>([])

  const mode: ScanMode = params.get('mode') === 'outfit' ? 'outfit' : 'shelf'
  const setMode = (next: ScanMode) =>
    setParams(
      (prev) => {
        const copy = new URLSearchParams(prev)
        if (next === 'outfit') copy.set('mode', 'outfit')
        else copy.delete('mode')
        return copy
      },
      { replace: true },
    )

  const [phase, setPhase] = useState<'intro' | 'working' | 'review'>('intro')
  const [consentFor, setConsentFor] = useState<Source>()
  const [photoUrl, setPhotoUrl] = useState<string>()
  const [error, setError] = useState<{ kind: ScanErrorKind | 'photo'; limit?: number }>()
  const [rows, setRows] = useState<Row[]>([])
  const [notes, setNotes] = useState('')
  const [remaining, setRemaining] = useState<number>()
  const [tick, setTick] = useState(0)
  const [saving, setSaving] = useState(false)
  const [showBoxes, setShowBoxes] = useState(true)
  const [activeKey, setActiveKey] = useState<string>()
  const [logOutfit, setLogOutfit] = useState(false)
  const [wearDate, setWearDate] = useState(today)
  const [saveAsOutfit, setSaveAsOutfit] = useState(false)
  const [outfitName, setOutfitName] = useState('')

  const revokeCropUrls = () => {
    for (const url of cropUrlsRef.current) URL.revokeObjectURL(url)
    cropUrlsRef.current = []
  }

  useEffect(() => () => (photoUrl ? URL.revokeObjectURL(photoUrl) : undefined), [photoUrl])
  useEffect(() => () => revokeCropUrls(), [])
  useEffect(() => {
    if (phase !== 'working') return
    const id = setInterval(() => setTick((n) => n + 1), 1800)
    return () => clearInterval(id)
  }, [phase])

  const open = (source: Source) => (source === 'camera' ? camera.current : library.current)?.click()

  // The photo goes to a third-party AI, so ask once, first. Opening the picker stays inside the
  // tap on "Agree", which phones require for camera access.
  const start = (source: Source) => {
    if (!settings?.aiConsentAt) setConsentFor(source)
    else open(source)
  }
  const agree = () => {
    const source = consentFor
    setConsentFor(undefined)
    void updateSettings({ aiConsentAt: nowIso() })
    if (source) open(source)
  }

  const run = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file || !settings) return
    setError(undefined)
    setPhase('working')
    setTick(0)
    revokeCropUrls()
    try {
      const photo = await processImage(file, SCAN_MAX_PX)
      setPhotoUrl(URL.createObjectURL(new Blob([photo.bytes], { type: photo.type })))
      let deviceId = settings.deviceId
      if (!deviceId) {
        deviceId = newId()
        await updateSettings({ deviceId })
      }
      const result = await scanPhoto(photo, deviceId, mode)
      const crops = await cropScanPhotos(
        photo,
        result.items.map((item) => item.box),
      )
      const owned = existingItems ?? []
      const usedMatches = new Set<string>()
      const nextRows: Row[] = result.items.map((item, i) => {
        const crop = crops[i]
        const cropUrl = crop ? URL.createObjectURL(new Blob([crop.bytes], { type: crop.type })) : undefined
        if (cropUrl) cropUrlsRef.current.push(cropUrl)
        const name = scanItemName(item, (c) => t(`categorySingular.${c}`))
        const match = findWardrobeMatch(
          { name, category: item.category, colour: item.colour ?? undefined },
          owned.filter((o) => !usedMatches.has(o.id)),
        )
        if (match) usedMatches.add(match.id)
        return {
          key: newId(),
          name,
          category: item.category,
          colour: item.colour ?? undefined,
          seasons: item.seasons !== undefined ? item.seasons : [...categoryDef(item.category).defaultSeasons],
          confidence: item.confidence,
          box: item.box,
          crop,
          cropUrl,
          keepPhoto: Boolean(crop),
          matchedItem: match,
          useExisting: false,
        }
      })
      setRows(nextRows)
      setActiveKey(nextRows[0]?.key)
      setShowBoxes(true)
      setLogOutfit(mode === 'outfit' && nextRows.length > 0)
      setWearDate(today)
      setSaveAsOutfit(false)
      setOutfitName(t('outfits.defaultName', { n: (outfits?.length ?? 0) + 1 }))
      setNotes(result.notes)
      setRemaining(result.remaining)
      setPhase('review')
    } catch (err) {
      if (err instanceof ScanError) setError({ kind: err.kind, limit: err.limit })
      else if (err instanceof ImageError) setError({ kind: 'photo' })
      else {
        console.error(err)
        setError({ kind: 'failed' })
      }
      setPhase('intro')
    }
  }

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const remove = (key: string) => {
    setRows((rs) => rs.filter((r) => r.key !== key))
    setActiveKey((prev) => (prev === key ? undefined : prev))
  }
  const addMissing = () => {
    const category = rows.at(-1)?.category ?? 'tshirts'
    const key = newId()
    setRows((rs) => [
      ...rs,
      {
        key,
        name: '',
        category,
        colour: undefined,
        seasons: [...categoryDef(category).defaultSeasons],
        confidence: 'added',
        keepPhoto: false,
        useExisting: false,
      },
    ])
    setActiveKey(key)
  }

  const jumpToRow = (key: string) => {
    setActiveKey(key)
    rowRefs.current.get(key)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const newRows = rows.filter((r) => !(r.useExisting && r.matchedItem))
  const linkedRows = rows.filter((r) => r.useExisting && r.matchedItem)
  const willLog = mode === 'outfit' && logOutfit && rows.length > 0
  const willSaveOutfit = mode === 'outfit' && saveAsOutfit && rows.length >= 2
  const canSubmit = newRows.length > 0 || willLog || willSaveOutfit

  const save = async () => {
    if (!canSubmit) return
    setSaving(true)
    try {
      const toCreate: NewItem[] = []
      const rowOrder: ({ kind: 'new'; index: number } | { kind: 'existing'; id: string })[] = []
      for (const r of rows) {
        if (r.useExisting && r.matchedItem) {
          rowOrder.push({ kind: 'existing', id: r.matchedItem.id })
          continue
        }
        const photoId = r.keepPhoto && r.crop ? await savePhoto(r.crop) : undefined
        rowOrder.push({ kind: 'new', index: toCreate.length })
        toCreate.push({
          name: r.name.trim() || t(`categorySingular.${r.category}`),
          category: r.category,
          colour: r.colour,
          seasons: r.seasons,
          photoId,
          placeholder: true, // still worth adding price and extra details later
        })
      }
      const createdIds = toCreate.length ? await addItems(toCreate) : []
      const allItemIds = rowOrder.map((entry) => (entry.kind === 'existing' ? entry.id : createdIds[entry.index]!))
      const validDate = isDateKey(wearDate) && wearDate <= today ? wearDate : today

      let savedOutfitId: string | undefined
      if (willSaveOutfit && allItemIds.length >= 2) {
        const finalOutfitName = outfitName.trim() || t('outfits.defaultName', { n: (outfits?.length ?? 0) + 1 })
        savedOutfitId = await saveOutfit(finalOutfitName, allItemIds)
      }

      const loggedIds = willLog && allItemIds.length > 0 ? await logMany(allItemIds, validDate, savedOutfitId) : []
      await updateSettings({ onboarded: true })

      const undoAll = () => {
        void (async () => {
          if (loggedIds.length) await unlogMany(loggedIds, validDate)
          if (savedOutfitId) await deleteOutfit(savedOutfitId)
          if (createdIds.length) await undoImport(createdIds)
        })()
      }

      navigate(willLog ? (validDate === today ? '/' : `/?date=${validDate}`) : '/wardrobe', { replace: true })
      const message =
        createdIds.length > 0 && willLog
          ? t('scan.addedAndLogged', { count: createdIds.length })
          : createdIds.length > 0
            ? t('scan.added', { count: createdIds.length })
            : t('scan.loggedOnly')
      toast(message, { label: t('common.undo'), onClick: undoAll })
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    revokeCropUrls()
    setRows([])
    setActiveKey(undefined)
    setNotes('')
    setPhotoUrl(undefined)
    setPhase('intro')
  }

  const hasBoxes = rows.some((r) => !!r.box)
  const submitLabel = !canSubmit
    ? t('scan.addNone')
    : newRows.length > 0 && willLog
      ? t('scan.addAndLog', { count: newRows.length })
      : newRows.length > 0
        ? t('scan.add', { count: newRows.length })
        : t('scan.logOnly', { count: linkedRows.length })

  return (
    <>
      <TopBar title={t('scan.title')} onBack={back} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void run(e.currentTarget)} />
      <input ref={library} type="file" accept="image/*" className="hidden" onChange={(e) => void run(e.currentTarget)} />

      <div className="mx-auto flex max-w-lg flex-col gap-5 px-4 pt-2 pb-32">
        {phase === 'intro' && (
          <>
            <fieldset>
              <legend className="sr-only">{t('scan.modeLabel')}</legend>
              <div className="grid grid-cols-2 gap-1 rounded-full border border-ink/[0.06] bg-sand/85 p-1">
                {(['shelf', 'outfit'] as const).map((m) => (
                  <label key={m} className="cursor-pointer">
                    <input type="radio" name="scan-mode" checked={mode === m} onChange={() => setMode(m)} className="peer sr-only" />
                    <span className="flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-ink/70 transition-[background-color,color,box-shadow] peer-checked:bg-card peer-checked:text-ink peer-checked:shadow-soft peer-focus-visible:outline-2 peer-focus-visible:outline-mak">
                      {m === 'shelf' ? <Shirt size={15} aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
                      {m === 'shelf' ? t('scan.modeShelf') : t('scan.modeOutfit')}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {error && (
              <p className="card-stitched rounded-[20px] bg-tint-maslo px-4 py-3 text-[14.5px]" role="alert">
                {error.kind === 'limit' && !error.limit ? t('scan.errorLimitNoNumber') : t(ERROR_TEXT[error.kind], { limit: error.limit ?? '' })}
              </p>
            )}
            <section className="card-soft p-5">
              <p className="text-[15px] leading-relaxed text-ink/85">{mode === 'outfit' ? t('scan.introOutfit') : t('scan.intro')}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button className="px-3 whitespace-nowrap" icon={<Camera size={18} aria-hidden="true" />} onClick={() => start('camera')}>
                  {t('scan.takePhoto')}
                </Button>
                <Button variant="ghost" className="px-3 whitespace-nowrap" icon={<ImagePlus size={18} aria-hidden="true" />} onClick={() => start('library')}>
                  {t('scan.choosePhoto')}
                </Button>
              </div>
            </section>

            <section className="card-stitched rounded-[24px] bg-tint-niebo p-5" aria-labelledby="tips-title">
              <h2 id="tips-title" className="label-caps flex items-center gap-1.5 !text-chaber-ink">
                <Lightbulb size={14} aria-hidden="true" />
                {t('scan.tipsTitle')}
              </h2>
              <ul className="mt-2.5 flex flex-col gap-2 text-[14.5px]">
                {(mode === 'outfit' ? (['scan.outfitTip1', 'scan.outfitTip2', 'scan.outfitTip3'] as const) : (['scan.tip1', 'scan.tip2', 'scan.tip3'] as const)).map(
                  (k) => (
                    <li key={k} className="flex gap-2.5">
                      <Flower size={16} petal="var(--color-chaber)" inner="var(--color-card)" className="mt-1 shrink-0" />
                      {t(k)}
                    </li>
                  ),
                )}
              </ul>
              <p className="mt-3 text-[14px] font-semibold">{mode === 'outfit' ? t('scan.outfitLayers') : t('scan.stacks')}</p>
            </section>

            <p className="px-1 text-[13.5px] leading-relaxed text-muted">
              {t('scan.privacy')} {t('scan.dailyLimit')}
            </p>
          </>
        )}

        {phase === 'working' && (
          <section className="flex flex-col items-center py-6 text-center" aria-live="polite" aria-busy="true">
            <div className="card-soft relative aspect-[4/5] w-56 overflow-hidden p-2">
              <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-sand">
                {photoUrl ? <img src={photoUrl} alt="" className="h-full w-full object-cover" /> : <ScanSearch size={48} className="m-auto mt-24 text-ink/30" aria-hidden="true" />}
                <div className="absolute inset-0 animate-pulse bg-gradient-to-b from-transparent via-card/45 to-transparent" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-6 font-display text-[1.4rem]">{t(WORKING[tick % WORKING.length]!)}</p>
            <span className="sr-only">{t('scan.working')}</span>
          </section>
        )}

        {phase === 'review' && (
          <>
            <section className="card-soft overflow-hidden p-2.5">
              {photoUrl && (
                <div className="flex justify-center overflow-hidden rounded-[16px] bg-sand/70">
                  <div className="relative inline-block max-w-full">
                    <img src={photoUrl} alt="" className="block max-h-[46dvh] h-auto max-w-full w-auto" />
                    {hasBoxes &&
                      showBoxes &&
                      rows.map((row, index) => {
                        if (!row.box) return null
                        const isActive = activeKey === row.key
                        return (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() => jumpToRow(row.key)}
                            aria-label={`${index + 1}. ${row.name || t(`categorySingular.${row.category}`)}`}
                            style={{
                              left: `${row.box.x * 100}%`,
                              top: `${row.box.y * 100}%`,
                              width: `${row.box.w * 100}%`,
                              height: `${row.box.h * 100}%`,
                            }}
                            className={`absolute cursor-pointer rounded-xl transition-[border-color,background-color,box-shadow] ${
                              isActive
                                ? 'z-10 border-2 border-mak bg-mak/14 shadow-[0_0_0_2px_rgb(255_255_255/0.85)]'
                                : 'border-[1.5px] border-card/90 bg-ink/8 hover:border-mak hover:bg-mak/10'
                            }`}
                          >
                            <span
                              className={`absolute top-1 left-1 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11.5px] font-bold shadow-sm ${
                                isActive ? 'bg-mak text-card' : 'bg-ink/85 text-card'
                              }`}
                            >
                              {index + 1}
                            </span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1">
                <div>
                  <h2 className="text-[1.4rem] leading-tight">{rows.length ? t('scan.found', { count: rows.length }) : t('scan.noneFound')}</h2>
                  {remaining !== undefined && <p className="text-[13px] text-muted">{t('scan.remaining', { count: remaining })}</p>}
                </div>
                {hasBoxes && (
                  <button
                    type="button"
                    onClick={() => setShowBoxes((v) => !v)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-ink/12 bg-paper px-3.5 text-[13px] font-semibold text-ink/85 transition-colors hover:bg-sand"
                  >
                    {showBoxes ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                    {showBoxes ? t('scan.hideBoxes') : t('scan.showBoxes')}
                  </button>
                )}
              </div>
              {hasBoxes && showBoxes && <p className="px-2 pb-1 text-[13px] text-muted">{t('scan.tapBoxHint')}</p>}
            </section>

            {notes && <p className="card-stitched rounded-[20px] bg-tint-bez px-4 py-3 text-[14.5px]">{notes}</p>}
            <p className="px-1 text-[14px] text-muted">
              {t('scan.reviewHint')} {mode === 'outfit' ? t('scan.outfitLayers') : t('scan.stacks')}
            </p>

            <ul className="flex flex-col gap-3">
              {rows.map((row, index) => {
                const isActive = activeKey === row.key
                const allYear = isAllYear(row.seasons)
                const showingCrop = Boolean(row.cropUrl && row.keepPhoto)
                const linked = Boolean(row.useExisting && row.matchedItem)
                return (
                  <li
                    key={row.key}
                    ref={(el) => {
                      if (el) rowRefs.current.set(row.key, el)
                      else rowRefs.current.delete(row.key)
                    }}
                    onClick={() => setActiveKey(row.key)}
                    className={`rounded-[22px] border p-3.5 shadow-soft transition-[border-color,box-shadow] ${
                      isActive
                        ? 'border-mak/50 bg-card ring-2 ring-mak/15'
                        : linked
                          ? 'border-chaber/30 bg-tint-niebo/55'
                          : row.confidence === 'low'
                            ? 'border-slonecznik/50 bg-tint-maslo ring-1 ring-slonecznik/40'
                            : 'border-ink/[0.07] bg-card'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative shrink-0">
                        <span
                          className="flex h-16 w-14 items-center justify-center overflow-hidden rounded-[14px] border border-ink/[0.08]"
                          style={{ background: colourWash({ colour: row.colour }) }}
                        >
                          {showingCrop && !linked ? (
                            <img src={row.cropUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <CategoryIcon category={row.category} size={26} className="text-ink/60" />
                          )}
                        </span>
                        <span
                          className={`absolute -top-1.5 -left-1.5 flex h-5.5 min-w-5.5 items-center justify-center rounded-full px-1 text-[11px] font-bold shadow-xs ${
                            isActive ? 'bg-mak text-card' : 'bg-ink text-card'
                          }`}
                          aria-hidden="true"
                        >
                          {index + 1}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        {row.matchedItem && (
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-tint-niebo px-3 py-2 text-[12.5px]">
                            <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-chaber-ink">
                              <Link2 size={14} className="shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {linked ? t('scan.matchLinked', { name: row.matchedItem.name }) : t('scan.matchFound', { name: row.matchedItem.name })}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                update(row.key, { useExisting: !row.useExisting })
                              }}
                              className="cursor-pointer rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold text-ink shadow-2xs hover:bg-paper"
                            >
                              {linked ? t('scan.addAsNew') : t('scan.linkExisting')}
                            </button>
                          </div>
                        )}

                        {linked ? (
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[15px] font-semibold text-ink">{row.matchedItem!.name}</p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                remove(row.key)
                              }}
                              aria-label={t('scan.remove', { name: row.matchedItem!.name })}
                              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/55 hover:bg-sand hover:text-ink"
                            >
                              <X size={18} aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5">
                              <label className="min-w-0 flex-1">
                                <span className="sr-only">{t('scan.name')}</span>
                                <input
                                  value={row.name}
                                  onFocus={() => setActiveKey(row.key)}
                                  onChange={(e) => update(row.key, { name: e.target.value })}
                                  placeholder={t(`categorySingular.${row.category}`)}
                                  className="min-h-11 w-full rounded-xl border border-ink/18 bg-card px-3 text-[15.5px] font-semibold placeholder:font-normal placeholder:text-ink/50 focus:border-mak focus:ring-3 focus:ring-mak/15 focus:outline-none"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  remove(row.key)
                                }}
                                aria-label={t('scan.remove', { name: row.name || t(`categorySingular.${row.category}`) })}
                                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/55 hover:bg-sand hover:text-ink"
                              >
                                <X size={18} aria-hidden="true" />
                              </button>
                            </div>

                            <div className="mt-2 grid grid-cols-2 gap-2">
                              <label>
                                <span className="sr-only">{t('scan.category')}</span>
                                <select value={row.category} onChange={(e) => update(row.key, { category: e.target.value as CategoryId })} className={select}>
                                  {CATEGORIES.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {t(`categories.${c.id}`)}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="relative flex items-center">
                                <span className="sr-only">{t('scan.colour')}</span>
                                {row.colour && <ColourDot item={{ colour: row.colour }} size={12} className="pointer-events-none absolute left-2.5" />}
                                <select
                                  value={row.colour ?? ''}
                                  onChange={(e) => update(row.key, { colour: (e.target.value || undefined) as ColourId | undefined })}
                                  className={`${select} ${row.colour ? 'pl-7' : ''}`}
                                >
                                  <option value="">{t('colours.none')}</option>
                                  {COLOURS.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {t(`colours.${c.id}`)}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={t('scan.seasons')}>
                              <button
                                type="button"
                                aria-pressed={allYear}
                                onClick={() => update(row.key, { seasons: [] })}
                                className={`min-h-8 cursor-pointer rounded-full border px-2.5 text-[12px] font-semibold transition-colors ${
                                  allYear ? 'border-ink bg-ink text-card' : 'border-ink/12 bg-paper text-ink/75 hover:border-ink/30'
                                }`}
                              >
                                {t('seasons.allYear')}
                              </button>
                              {SCAN_SEASONS.map((s) => {
                                const on = !allYear && row.seasons.includes(s)
                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => update(row.key, { seasons: toggleSeasonList(row.seasons, s) })}
                                    className={`min-h-8 cursor-pointer rounded-full border px-2.5 text-[12px] font-semibold transition-colors ${
                                      on ? 'border-koniczyna bg-tint-mieta text-koniczyna-ink' : 'border-ink/12 bg-paper text-ink/75 hover:border-ink/30'
                                    }`}
                                  >
                                    {t(`seasons.${s}`)}
                                  </button>
                                )
                              })}
                            </div>

                            {row.cropUrl && (
                              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-thread/80 pt-2">
                                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted">
                                  <ImageIcon size={14} aria-hidden="true" />
                                  {row.keepPhoto ? t('scan.photoBadge') : t('scan.useIcon')}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    update(row.key, { keepPhoto: !row.keepPhoto })
                                  }}
                                  className="min-h-8 cursor-pointer rounded-full px-2.5 text-[12.5px] font-semibold text-mak hover:bg-mak-soft/60"
                                >
                                  {row.keepPhoto ? t('scan.useIcon') : t('scan.keepPhoto')}
                                </button>
                              </div>
                            )}

                            {(row.confidence === 'low' || row.confidence === 'medium') && (
                              <p className={`mt-2 text-[13px] ${row.confidence === 'low' ? 'font-semibold text-ink' : 'text-muted'}`}>
                                {row.confidence === 'low' ? t('scan.checkLow') : t('scan.checkMedium')}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            {mode === 'outfit' && rows.length > 0 && (
              <section className="card-soft flex flex-col gap-3.5 p-4.5" aria-labelledby="outfit-options-title">
                <h3 id="outfit-options-title" className="label-caps">
                  {t('scan.outfitOptionsTitle')}
                </h3>
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={logOutfit}
                    onChange={(e) => setLogOutfit(e.target.checked)}
                    className="h-5.5 w-5.5 shrink-0 accent-mak"
                  />
                  <span className="font-semibold">{t('scan.logOutfit')}</span>
                </label>
                {logOutfit && (
                  <div className="pl-8">
                    <Field label={t('scan.logDate')}>
                      {(p) => <TextInput {...p} type="date" max={today} value={wearDate} onChange={(e) => setWearDate(e.target.value)} />}
                    </Field>
                  </div>
                )}
                {rows.length >= 2 && (
                  <>
                    <label className="flex cursor-pointer items-center gap-3 border-t border-thread/80 pt-3">
                      <input
                        type="checkbox"
                        checked={saveAsOutfit}
                        onChange={(e) => setSaveAsOutfit(e.target.checked)}
                        className="h-5.5 w-5.5 shrink-0 accent-mak"
                      />
                      <span className="font-semibold">{t('scan.saveAsOutfit')}</span>
                    </label>
                    {saveAsOutfit && (
                      <div className="pl-8">
                        <Field label={t('outfits.name')}>
                          {(p) => (
                            <TextInput
                              {...p}
                              value={outfitName}
                              onChange={(e) => setOutfitName(e.target.value)}
                              placeholder={t('outfits.namePlaceholder')}
                              autoComplete="off"
                            />
                          )}
                        </Field>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            <Button variant="ghost" icon={<Plus size={18} aria-hidden="true" />} onClick={addMissing}>
              {t('scan.addMissing')}
            </Button>
            <Button variant="quiet" onClick={reset}>
              {t('scan.startOver')}
            </Button>
          </>
        )}
      </div>

      {phase === 'review' && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-thread/80 bg-paper/92 pb-safe backdrop-blur-md">
          <div className="mx-auto max-w-lg px-4 py-3">
            <Button block disabled={!canSubmit || saving} onClick={() => void save()}>
              {submitLabel}
            </Button>
          </div>
        </div>
      )}

      <Sheet open={!!consentFor} title={t('scan.consentTitle')} onClose={() => setConsentFor(undefined)}>
        <div className="flex flex-col gap-3 text-[15px] leading-relaxed">
          <p>{t('scan.consentBody1')}</p>
          <p className="text-ink/80">{t('scan.consentBody2')}</p>
          <button
            type="button"
            onClick={() => openExternal('https://www.anthropic.com/legal/privacy')}
            className="self-start cursor-pointer text-[14.5px] font-semibold text-ink underline underline-offset-4"
          >
            {t('scan.consentLink')}
          </button>
          <Button block className="mt-2" onClick={agree}>
            {t('scan.consentAgree')}
          </Button>
          <Button variant="quiet" block onClick={() => setConsentFor(undefined)}>
            {t('scan.consentLater')}
          </Button>
        </div>
      </Sheet>
    </>
  )
}
