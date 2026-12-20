import type { CategoryId, ColourId, Item, Season } from './types.js'
import { CATEGORY_IDS, isCategoryId } from './categories.js'
import { COLOUR_IDS, isColourId } from './colours.js'

// The wardrobe photo scan: what the server asks Claude for, and how both the server and the
// app check the answer before anything reaches the review screen. Shared by api/ and src/.

/** Long edge of the photo sent for scanning: enough to tell folded pieces apart, cheap to send. */
export const SCAN_MAX_PX = 1600
/** The server refuses anything bigger than this (base64 characters, about 4.5 MB of image). */
export const SCAN_MAX_BASE64 = 6_000_000
export const SCAN_MEDIA_TYPES = ['image/jpeg', 'image/webp', 'image/png'] as const
export type ScanMediaType = (typeof SCAN_MEDIA_TYPES)[number]
export const SCAN_MODES = ['shelf', 'outfit'] as const
export type ScanMode = (typeof SCAN_MODES)[number]
export const isScanMode = (value: unknown): value is ScanMode => typeof value === 'string' && SCAN_MODES.includes(value as ScanMode)
/** More rows than this means the answer went wrong, not a very full shelf. */
export const SCAN_MAX_ITEMS = 60
/** Boxes smaller than 4% of the photo produce blurry slivers, so ignore them. */
const MIN_BOX_SIDE = 0.04

export const SCAN_SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']

export type Confidence = 'high' | 'medium' | 'low'

/** Normalised bounding box (0 to 1 of the photo's width and height). */
export interface ScanBox {
  x: number
  y: number
  w: number
  h: number
}

/** Pixel crop rectangle on a decoded image. */
export interface CropRect {
  sx: number
  sy: number
  sw: number
  sh: number
}

export interface ScanItem {
  category: CategoryId
  colour: ColourId | null
  /** A few words, usable as the piece's name ("Navy striped shirt"). */
  description: string
  confidence: Confidence
  /** Empty means all year; omitted when the model did not return seasons. */
  seasons?: Season[]
  /** Visible garment bounds in the photo (0 to 1), when distinct enough to crop. */
  box?: ScanBox
}

export interface ScanResult {
  items: ScanItem[]
  /** A short note for the person, e.g. that a folded stack was hard to count. May be empty. */
  notes: string
}

/** JSON Schema for structured output: every answer has exactly this shape. */
export const SCAN_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'notes'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'colour', 'description', 'confidence', 'seasons', 'box'],
        properties: {
          category: { type: 'string', enum: [...CATEGORY_IDS] },
          colour: { anyOf: [{ type: 'string', enum: [...COLOUR_IDS] }, { type: 'null' }] },
          description: { type: 'string' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          seasons: { type: 'array', items: { type: 'string', enum: [...SCAN_SEASONS] } },
          box: {
            anyOf: [
              {
                type: 'object',
                additionalProperties: false,
                required: ['x', 'y', 'w', 'h'],
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  w: { type: 'number' },
                  h: { type: 'number' },
                },
              },
              { type: 'null' },
            ],
          },
        },
      },
    },
    notes: { type: 'string' },
  },
} as const

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const CONFIDENCE: readonly Confidence[] = ['high', 'medium', 'low']

function clean(text: string, max: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, max)
}

const round4 = (n: number) => Math.round(n * 10_000) / 10_000

/** Validate and clamp a normalised bounding box. Drops degenerate or tiny slivers. */
export function validateBox(raw: unknown): ScanBox | null {
  if (!isObj(raw)) return null
  const { x, y, w, h } = raw
  if (typeof x !== 'number' || typeof y !== 'number' || typeof w !== 'number' || typeof h !== 'number') return null
  if (![x, y, w, h].every(Number.isFinite)) return null
  if (w <= 0 || h <= 0) return null
  const cx = Math.max(0, Math.min(1, x))
  const cy = Math.max(0, Math.min(1, y))
  const right = Math.max(cx, Math.min(1, x + w))
  const bottom = Math.max(cy, Math.min(1, y + h))
  const cw = right - cx
  const ch = bottom - cy
  if (cw < MIN_BOX_SIDE || ch < MIN_BOX_SIDE) return null
  return { x: round4(cx), y: round4(cy), w: round4(cw), h: round4(ch) }
}

/** Normalise a season list: deduplicated in calendar order, with all four collapsed to [] (all year). */
export function validateSeasons(raw: unknown): Season[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const picked = new Set<Season>()
  for (const s of raw) {
    if (SCAN_SEASONS.includes(s as Season)) picked.add(s as Season)
  }
  if (picked.size === SCAN_SEASONS.length) return []
  return SCAN_SEASONS.filter((s) => picked.has(s))
}

/** Convert a normalised box into pixel crop bounds with gentle breathing room around the garment. */
export function paddedCropRect(box: ScanBox, imgWidth: number, imgHeight: number, pad = 0.08): CropRect {
  const px = box.w * pad
  const py = box.h * pad
  const x0 = Math.max(0, box.x - px)
  const y0 = Math.max(0, box.y - py)
  const x1 = Math.min(1, box.x + box.w + px)
  const y1 = Math.min(1, box.y + box.h + py)
  const sx = Math.max(0, Math.min(imgWidth - 1, Math.floor(x0 * imgWidth)))
  const sy = Math.max(0, Math.min(imgHeight - 1, Math.floor(y0 * imgHeight)))
  const ex = Math.max(sx + 1, Math.min(imgWidth, Math.ceil(x1 * imgWidth)))
  const ey = Math.max(sy + 1, Math.min(imgHeight, Math.ceil(y1 * imgHeight)))
  return { sx, sy, sw: ex - sx, sh: ey - sy }
}

/**
 * Check an answer before using it. Rows that don't fit the shape are dropped rather than
 * failing the whole scan; anything that isn't a scan result at all returns null.
 */
export function validateScanResult(value: unknown): ScanResult | null {
  if (!isObj(value) || !Array.isArray(value.items)) return null
  const items: ScanItem[] = []
  for (const raw of value.items.slice(0, SCAN_MAX_ITEMS)) {
    if (!isObj(raw)) continue
    const { category, colour, description, confidence } = raw
    if (!isCategoryId(category)) continue
    if (typeof description !== 'string') continue
    const seasons = validateSeasons(raw.seasons)
    const box = validateBox(raw.box)
    const item: ScanItem = {
      category,
      colour: isColourId(colour) ? colour : null,
      description: clean(description, 60),
      confidence: CONFIDENCE.includes(confidence as Confidence) ? (confidence as Confidence) : 'low',
    }
    if (seasons !== undefined) item.seasons = seasons
    if (box !== null) item.box = box
    items.push(item)
  }
  return { items, notes: typeof value.notes === 'string' ? clean(value.notes, 300) : '' }
}

/** The piece name for a row: the description, capitalised, or the category's own name. */
export function scanItemName(item: Pick<ScanItem, 'description' | 'category'>, nameForCategory: (c: CategoryId) => string): string {
  const d = item.description.trim()
  return d ? d.charAt(0).toLocaleUpperCase() + d.slice(1) : nameForCategory(item.category)
}

const WEARABLE_STATUSES = new Set<Item['status']>(['active', 'occasion', 'sentimental'])

function normalizeName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[łŁ]/g, 'l')
    .toLowerCase()
    .trim()
}

function tokens(text: string): Set<string> {
  return new Set(
    normalizeName(text)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3),
  )
}

/**
 * Find an existing wearable piece that likely matches a scanned item, so uploading an outfit
 * photo does not create duplicates of clothes already in the wardrobe.
 */
export function findWardrobeMatch(
  candidate: { name: string; category: CategoryId; colour?: ColourId },
  owned: readonly Item[],
): Item | undefined {
  const pool = owned.filter((i) => i.kind === 'owned' && WEARABLE_STATUSES.has(i.status))
  const norm = normalizeName(candidate.name)
  if (!norm) return undefined

  const exact = pool.find((i) => normalizeName(i.name) === norm)
  if (exact) return exact

  if (!candidate.colour) return undefined
  const candTokens = tokens(candidate.name)
  if (candTokens.size < 2) return undefined

  let best: Item | undefined
  let bestScore = 0
  for (const item of pool) {
    if (item.category !== candidate.category || item.colour !== candidate.colour) continue
    let overlap = 0
    for (const w of tokens(item.name)) {
      if (candTokens.has(w)) overlap++
    }
    if (overlap >= 2 && overlap > bestScore) {
      bestScore = overlap
      best = item
    }
  }
  return best
}
