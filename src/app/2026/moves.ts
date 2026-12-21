import { CHAPTERS, DECOR, LINKS } from './chapters'

/** Where everyone has dragged things, per layout. dx/dy in % of the bed's width. */
export type SharedMove = { dx: number; dy: number; z: number }
export type SharedMoves = { narrow: Record<string, SharedMove>; wide: Record<string, SharedMove> }

/** Everything that can be dragged on the bed. */
export const DRAGGABLE_IDS = new Set([...DECOR, ...CHAPTERS, ...LINKS].map((o) => o.id))

/** How far off its spot something may go (% of bed width). Generous: the canvas pans. */
export const MAX_OFFSET = 400

const isMove = (m: unknown): m is SharedMove =>
  !!m &&
  typeof m === 'object' &&
  ['dx', 'dy', 'z'].every((k) => Number.isFinite((m as Record<string, unknown>)[k]))

const isLayer = (l: unknown): l is Record<string, SharedMove> =>
  !!l && typeof l === 'object' && Object.values(l).every(isMove)

export function isSharedMoves(v: unknown): v is SharedMoves {
  return !!v && typeof v === 'object' && isLayer((v as SharedMoves).narrow) && isLayer((v as SharedMoves).wide)
}

export const NO_MOVES = (): SharedMoves => ({ narrow: {}, wide: {} })
