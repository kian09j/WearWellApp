import { fitWithin, MAX_PHOTO_SIZE } from '../domain/imageSize'
import { paddedCropRect, type ScanBox } from '../domain/scan'
import type { NewPhoto } from '../data'

export class ImageError extends Error {}

export function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // honours the EXIF rotation of phone photos
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

async function encodeCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, width: number, height: number): Promise<NewPhoto> {
  let blob = await toBlob(canvas, 'image/webp', 0.82)
  if (!blob || blob.type !== 'image/webp') {
    // JPEG has no transparency: put product shots with a transparent background on white
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    blob = await toBlob(canvas, 'image/jpeg', 0.85)
  }
  if (!blob) throw new ImageError('Could not encode')
  return { bytes: await blob.arrayBuffer(), type: blob.type, width, height }
}

/**
 * Shrink a camera photo or screenshot to at most 800px and re-encode it as WebP (JPEG where
 * the browser cannot write WebP, e.g. Safari). Re-encoding also drops EXIF data such as the
 * GPS location a phone camera embeds.
 */
export async function processImage(file: Blob, max = MAX_PHOTO_SIZE): Promise<NewPhoto> {
  let source: ImageBitmap | HTMLImageElement
  try {
    source = await decode(file)
  } catch {
    throw new ImageError('Unreadable image')
  }
  try {
    const { width, height } = fitWithin(source.width, source.height, max)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new ImageError('No canvas')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, width, height)
    return await encodeCanvas(canvas, ctx, width, height)
  } finally {
    if ('close' in source) source.close()
  }
}

/**
 * Crop each detected garment out of the scanned photo on the device. Decodes the source once,
 * pads each box slightly so edges are not clipped, and caps each crop at 800px.
 */
export async function cropScanPhotos(
  photo: NewPhoto,
  boxes: readonly (ScanBox | undefined)[],
  max = MAX_PHOTO_SIZE,
): Promise<(NewPhoto | undefined)[]> {
  if (!boxes.some(Boolean)) return boxes.map(() => undefined)
  let source: ImageBitmap | HTMLImageElement
  try {
    source = await decode(new Blob([photo.bytes], { type: photo.type }))
  } catch {
    return boxes.map(() => undefined)
  }
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    if ('close' in source) source.close()
    return boxes.map(() => undefined)
  }

  try {
    const out: (NewPhoto | undefined)[] = []
    for (const box of boxes) {
      if (!box) {
        out.push(undefined)
        continue
      }
      try {
        const { sx, sy, sw, sh } = paddedCropRect(box, source.width, source.height)
        const { width, height } = fitWithin(sw, sh, max)
        canvas.width = width
        canvas.height = height
        ctx.globalCompositeOperation = 'source-over'
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height)
        out.push(await encodeCanvas(canvas, ctx, width, height))
      } catch {
        out.push(undefined)
      }
    }
    return out
  } finally {
    if ('close' in source) source.close()
  }
}
