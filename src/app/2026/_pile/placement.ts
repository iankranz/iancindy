import type { Spot } from '../chapters'
import type { PileItem } from './types'

/**
 * Where visitor items land on the bed: a loose masonry below our things,
 * newest first, with a little random-looking tilt and nudge per item (from
 * its id, so everyone sees the same pile).
 */

type LayoutSpec = { cols: number; unitPx: number; widths: Record<PileItem['kind'], number>; gap: number }

const SPECS: Record<'narrow' | 'wide', LayoutSpec> = {
  narrow: { cols: 2, unitPx: 3.9, widths: { polaroid: 40, tag: 42, object: 34 }, gap: 7 },
  wide: { cols: 4, unitPx: 11, widths: { polaroid: 17, tag: 19, object: 15 }, gap: 4 },
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}

/** Rough rendered height in bed units, so items don't stack on each other. */
function heightOf(item: PileItem, w: number, unitPx: number) {
  const px = w * unitPx
  const textLines = (fontPx: number, innerPx: number) =>
    Math.max(1, Math.ceil((item.text.length * fontPx * 0.52) / Math.max(innerPx, 40)))
  let h: number
  if (item.kind === 'polaroid') h = px * 0.95 + textLines(15, px - 16) * 19 + 44
  else if (item.kind === 'tag') h = textLines(15, px - 46) * 20 + 56
  else h = px / (item.aspect || 1) + textLines(14, Math.min(200, px)) * 18 + 34
  return h / unitPx
}

export type PlacedItem = PileItem & { narrow: Spot; wide: Spot }

export function placeVisitors(items: PileItem[], top: { narrow: number; wide: number }) {
  const heights = { narrow: top.narrow, wide: top.wide }
  const placed: PlacedItem[] = items.map((it) => ({ ...it, narrow: { x: 0, y: 0, w: 0, r: 0 }, wide: { x: 0, y: 0, w: 0, r: 0 } }))
  for (const key of ['narrow', 'wide'] as const) {
    const spec = SPECS[key]
    const colW = 100 / spec.cols
    const cols = Array.from({ length: spec.cols }, () => top[key])
    placed.forEach((it) => {
      const w = spec.widths[it.kind]
      const c = cols.indexOf(Math.min(...cols))
      const r1 = hash(it.id)
      const r2 = hash(it.id + 'x')
      const jitter = (colW - w) / 2
      it[key] = {
        x: c * colW + jitter + (r2 - 0.5) * jitter * 1.4,
        y: cols[c] + r1 * spec.gap * 0.6,
        w,
        r: (r1 - 0.5) * 14,
      }
      cols[c] += heightOf(it, w, spec.unitPx) + spec.gap
    })
    heights[key] = Math.max(top[key], ...cols)
  }
  return { placed, heights }
}
