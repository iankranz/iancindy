/**
 * Tap-to-cut-out for visitor objects, using MediaPipe's Interactive
 * Segmenter ("magic touch"): the visitor taps their object in a photo and
 * gets it back with the background removed. It all runs on the phone; the
 * photo isn't sent anywhere until they choose to add it.
 *
 * The library is loaded only when someone picks "Object", since it's a few
 * MB. If it can't load, the caller falls back to a plain sticker crop.
 */

import type { InteractiveSegmenter } from '@mediapipe/tasks-vision'

const VERSION = '0.10.35' // keep in step with package.json
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite'

let segmenter: Promise<InteractiveSegmenter> | null = null

export function loadSegmenter() {
  if (!segmenter) {
    segmenter = (async () => {
      const { FilesetResolver, InteractiveSegmenter } = await import('@mediapipe/tasks-vision')
      const vision = await FilesetResolver.forVisionTasks(WASM)
      return InteractiveSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL },
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      })
    })()
    // Let a later tap retry if this attempt failed
    segmenter.catch(() => (segmenter = null))
  }
  return segmenter
}

/**
 * Cut out whatever is at (x, y), given as 0–1 fractions of the photo.
 * Returns a transparent canvas cropped to the object, or null if nothing
 * sensible was found.
 */
export async function cutOut(photo: HTMLCanvasElement, x: number, y: number, maxSide = 800) {
  const seg = await loadSegmenter()
  const conf = await new Promise<Float32Array>((resolve, reject) => {
    try {
      seg.segment(photo, { keypoint: { x, y } }, (result) => {
        const m = result.confidenceMasks?.[0]
        if (!m) return reject(new Error('No mask'))
        // Copy out before the callback returns; MediaPipe frees the mask after
        resolve(new Float32Array(m.getAsFloat32Array()))
        result.close()
      })
    } catch (e) {
      reject(e)
    }
  })

  const w = photo.width
  const h = photo.height
  // Alpha from confidence, with a soft ramp so edges aren't jagged
  const alpha = new Uint8ClampedArray(w * h)
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  let count = 0
  for (let i = 0; i < conf.length; i++) {
    const a = Math.max(0, Math.min(1, (conf[i] - 0.35) / 0.3))
    alpha[i] = a * 255
    if (a > 0.5) {
      const px = i % w
      const py = (i - px) / w
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
      count++
    }
  }
  // Too small to be an object, or the whole frame (it picked the background)
  if (count < w * h * 0.005 || count > w * h * 0.92) return null

  // Keep only the piece that was tapped, so stray bits elsewhere drop out
  const keep = connectedFrom(alpha, w, h, Math.round(x * (w - 1)), Math.round(y * (h - 1)))
  if (keep) {
    minX = w
    minY = h
    maxX = -1
    maxY = -1
    for (let i = 0; i < alpha.length; i++) {
      if (!keep[i]) {
        alpha[i] = 0
        continue
      }
      const px = i % w
      const py = (i - px) / w
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
    }
  }

  const full = photo.getContext('2d')!.getImageData(0, 0, w, h)
  for (let i = 0; i < alpha.length; i++) full.data[i * 4 + 3] = alpha[i]
  const pad = Math.round(Math.max(w, h) * 0.01)
  minX = Math.max(0, minX - pad)
  minY = Math.max(0, minY - pad)
  maxX = Math.min(w - 1, maxX + pad)
  maxY = Math.min(h - 1, maxY + pad)
  const cw = maxX - minX + 1
  const ch = maxY - minY + 1

  const tmp = document.createElement('canvas')
  tmp.width = w
  tmp.height = h
  tmp.getContext('2d')!.putImageData(full, 0, 0)

  const scale = Math.min(1, maxSide / Math.max(cw, ch))
  const out = document.createElement('canvas')
  out.width = Math.round(cw * scale)
  out.height = Math.round(ch * scale)
  const ctx = out.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(tmp, minX, minY, cw, ch, 0, 0, out.width, out.height)
  return out
}

/**
 * Pixels connected to the tap (through solid ones), plus a 2px soft edge.
 * Null if the tap itself didn't land on the object.
 */
function connectedFrom(alpha: Uint8ClampedArray, w: number, h: number, sx: number, sy: number) {
  const solid = (i: number) => alpha[i] > 127
  const start = sy * w + sx
  if (!solid(start)) return null
  const seen = new Uint8Array(w * h)
  const stack = [start]
  seen[start] = 1
  while (stack.length) {
    const i = stack.pop()!
    const px = i % w
    const nbrs = [px > 0 ? i - 1 : -1, px < w - 1 ? i + 1 : -1, i - w, i + w]
    for (const n of nbrs) {
      if (n >= 0 && n < seen.length && !seen[n] && solid(n)) {
        seen[n] = 1
        stack.push(n)
      }
    }
  }
  // Grow by 2px so the soft edge around the solid part survives
  for (let pass = 0; pass < 2; pass++) {
    const grown = seen.slice()
    for (let i = 0; i < seen.length; i++) {
      if (seen[i]) continue
      const px = i % w
      if ((px > 0 && seen[i - 1]) || (px < w - 1 && seen[i + 1]) || seen[i - w] || seen[i + w]) grown[i] = 1
    }
    seen.set(grown)
  }
  return seen
}

/** Fallback when the cut-out tool can't load: a square crop with rounded corners. */
export function stickerCrop(photo: HTMLCanvasElement, side = 700) {
  const s = Math.min(photo.width, photo.height)
  const out = document.createElement('canvas')
  out.width = out.height = Math.min(side, s)
  const ctx = out.getContext('2d')!
  const r = out.width * 0.12
  ctx.beginPath()
  ctx.roundRect(0, 0, out.width, out.height, r)
  ctx.clip()
  ctx.drawImage(photo, (photo.width - s) / 2, (photo.height - s) / 2, s, s, 0, 0, out.width, out.height)
  return out
}
