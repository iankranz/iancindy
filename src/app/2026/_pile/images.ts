/** Browser-side image helpers for adding to the pile. */

/** Decode a picked photo, upright, scaled so its long side is at most maxSide. */
export async function loadPhoto(file: File, maxSide: number): Promise<HTMLCanvasElement> {
  // createImageBitmap applies EXIF rotation, so phone photos come out upright
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}

/** Centre square crop, for polaroids. */
export function squareCrop(src: HTMLCanvasElement, side: number): HTMLCanvasElement {
  const s = Math.min(src.width, src.height)
  const c = document.createElement('canvas')
  c.width = c.height = Math.min(side, s)
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, c.width, c.height)
  return c
}

function toBlob(c: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, quality))
}

/**
 * Encode for upload. WebP where the browser can write it (it falls back to
 * PNG silently when it can't), else JPEG for photos or PNG for cut-outs.
 */
export async function encode(c: HTMLCanvasElement, transparent: boolean): Promise<Blob> {
  const webp = await toBlob(c, 'image/webp', 0.86)
  if (webp && webp.type === 'image/webp') return webp
  const fallback = await toBlob(c, transparent ? 'image/png' : 'image/jpeg', 0.86)
  if (!fallback) throw new Error('Could not encode image')
  return fallback
}
