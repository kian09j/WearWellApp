import { describe, expect, it } from 'vitest'
import type { Item } from './types'
import { findWardrobeMatch, isScanMode, paddedCropRect, scanItemName, validateBox, validateScanResult, validateSeasons } from './scan'

function ownedItem(overrides: Partial<Item> & Pick<Item, 'id' | 'name' | 'category'>): Item {
  return {
    kind: 'owned',
    status: 'active',
    favourite: false,
    placeholder: false,
    sample: false,
    seasons: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('scan result validation', () => {
  it('keeps well-formed rows and tidies their text', () => {
    expect(
      validateScanResult({
        items: [
          {
            category: 'shirts',
            colour: 'white',
            description: '  White   linen shirt ',
            confidence: 'medium',
            seasons: ['summer', 'spring', 'summer'],
            box: { x: 0.1, y: 0.2, w: 0.35, h: 0.45 },
          },
        ],
        notes: ' All clear. ',
      }),
    ).toEqual({
      items: [
        {
          category: 'shirts',
          colour: 'white',
          description: 'White linen shirt',
          confidence: 'medium',
          seasons: ['spring', 'summer'],
          box: { x: 0.1, y: 0.2, w: 0.35, h: 0.45 },
        },
      ],
      notes: 'All clear.',
    })
  })

  it('drops rows it cannot trust instead of failing the whole scan', () => {
    const result = validateScanResult({
      items: [
        { category: 'spaceship', colour: 'black', description: 'x', confidence: 'high' },
        { category: 'jeans', colour: 'teal', description: 'Wide jeans', confidence: 'very sure', box: { x: 0.5, y: 0.5, w: 0.01, h: 0.2 } },
        'nonsense',
        { category: 'shoes', description: 42 },
      ],
      notes: 7,
    })
    expect(result).toEqual({ items: [{ category: 'jeans', colour: null, description: 'Wide jeans', confidence: 'low' }], notes: '' })
  })

  it('rejects answers that are not a scan result at all, and caps runaway lists', () => {
    expect(validateScanResult(null)).toBeNull()
    expect(validateScanResult({ items: 'lots' })).toBeNull()
    const many = { items: Array.from({ length: 100 }, () => ({ category: 'tshirts', colour: null, description: 'Tee', confidence: 'low' })), notes: '' }
    expect(validateScanResult(many)!.items).toHaveLength(60)
  })

  it('names a piece from its description, or its category when there is none', () => {
    expect(scanItemName({ description: 'navy striped shirt', category: 'shirts' }, () => 'Shirt')).toBe('Navy striped shirt')
    expect(scanItemName({ description: '', category: 'shirts' }, () => 'Shirt')).toBe('Shirt')
  })

  it('normalises seasons and collapses all four to all-year []', () => {
    expect(validateSeasons(['winter', 'autumn', 'nonsense'])).toEqual(['autumn', 'winter'])
    expect(validateSeasons(['spring', 'summer', 'autumn', 'winter'])).toEqual([])
    expect(validateSeasons([])).toEqual([])
    expect(validateSeasons('winter')).toBeUndefined()
  })

  it('validates and clamps bounding boxes and ignores tiny slivers', () => {
    expect(validateBox({ x: -0.05, y: 0.8, w: 0.3, h: 0.35 })).toEqual({ x: 0, y: 0.8, w: 0.25, h: 0.2 })
    expect(validateBox({ x: 0.2, y: 0.2, w: 0.02, h: 0.3 })).toBeNull()
    expect(validateBox({ x: 0.2, y: 0.2, w: Number.NaN, h: 0.3 })).toBeNull()
    expect(validateBox(null)).toBeNull()
  })

  it('computes padded pixel crop rectangles clamped to the image bounds', () => {
    expect(paddedCropRect({ x: 0.2, y: 0.25, w: 0.5, h: 0.5 }, 1000, 800, 0.1)).toEqual({
      sx: 150,
      sy: 160,
      sw: 600,
      sh: 480,
    })
    expect(paddedCropRect({ x: 0, y: 0, w: 0.5, h: 1 }, 1000, 800, 0.1)).toEqual({
      sx: 0,
      sy: 0,
      sw: 550,
      sh: 800,
    })
  })

  it('validates scan modes', () => {
    expect(isScanMode('shelf')).toBe(true)
    expect(isScanMode('outfit')).toBe(true)
    expect(isScanMode('selfie')).toBe(false)
    expect(isScanMode(undefined)).toBe(false)
  })

  it('matches scanned pieces to existing wearable wardrobe items without false positives', () => {
    const wardrobe: Item[] = [
      ownedItem({ id: '1', name: 'Cream linen blazer', category: 'jackets', colour: 'cream' }),
      ownedItem({ id: '2', name: 'Blue wide-leg jeans', category: 'jeans', colour: 'blue' }),
      ownedItem({ id: '3', name: 'Black leather loafers', category: 'shoes', colour: 'black', status: 'archived' }),
      ownedItem({ id: '4', name: 'Camel wool coat', category: 'coats', colour: 'beige', kind: 'wishlist' }),
      ownedItem({ id: '5', name: 'Navy silk dress', category: 'dresses', colour: 'navy', status: 'occasion' }),
    ]

    // Exact normalised name match
    expect(findWardrobeMatch({ name: '  cream linen blazer ', category: 'jackets', colour: 'cream' }, wardrobe)?.id).toBe('1')
    // Same category + colour + >=2 shared tokens
    expect(findWardrobeMatch({ name: 'Blue wide jeans', category: 'jeans', colour: 'blue' }, wardrobe)?.id).toBe('2')
    // Matches occasion-wear items too
    expect(findWardrobeMatch({ name: 'Navy silk dress', category: 'dresses', colour: 'navy' }, wardrobe)?.id).toBe('5')
    // Ignores archived and wishlist items
    expect(findWardrobeMatch({ name: 'Black leather loafers', category: 'shoes', colour: 'black' }, wardrobe)).toBeUndefined()
    expect(findWardrobeMatch({ name: 'Camel wool coat', category: 'coats', colour: 'beige' }, wardrobe)).toBeUndefined()
    // Avoids false positives on single-word overlap or mismatched colour
    expect(findWardrobeMatch({ name: 'Blue jeans', category: 'jeans', colour: 'blue' }, wardrobe)?.id).toBe('2')
    expect(findWardrobeMatch({ name: 'Black wide jeans', category: 'jeans', colour: 'black' }, wardrobe)).toBeUndefined()
    expect(findWardrobeMatch({ name: 'Cream blazer', category: 'coats', colour: 'cream' }, wardrobe)).toBeUndefined()
    expect(findWardrobeMatch({ name: 'Blue trousers', category: 'jeans', colour: 'blue' }, wardrobe)).toBeUndefined()
  })
})
