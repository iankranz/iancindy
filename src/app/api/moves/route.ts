import { DRAGGABLE_IDS, isSharedMoves, MAX_OFFSET, NO_MOVES, type SharedMoves } from '../../2026/moves'
import { noStore, readBody, sharedDoc } from '../_lib/doc'

/**
 * Where everyone has dragged things on the 2026 bed. One arrangement per
 * layout (phones and big screens are laid out differently), shared by all.
 *
 *   GET → { narrow: { id: { dx, dy, z } }, wide: { … } }
 *   POST { layout, id, dx, dy } → move one thing (it lands on top)
 *   POST { layout, reset: true } → make the bed (everything back)
 *
 * Kept in Netlify Blobs (store "moves-2026").
 */

export const dynamic = 'force-dynamic'

const doc = () => sharedDoc<SharedMoves>('moves-2026', 'moves', NO_MOVES, isSharedMoves)

const clamp = (n: number) => Math.round(Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, n)) * 100) / 100

export async function GET() {
  return Response.json(await doc().get(), noStore)
}

export async function POST(req: Request) {
  const b = await readBody(req)
  const layout = b?.layout
  if (!b || (layout !== 'narrow' && layout !== 'wide')) return new Response('Bad request', { status: 400 })

  if (b.reset === true) {
    return Response.json(await doc().update((now) => ({ ...now, [layout]: {} })), noStore)
  }
  const { id, dx, dy } = b
  if (typeof id !== 'string' || !DRAGGABLE_IDS.has(id) || !Number.isFinite(dx) || !Number.isFinite(dy)) {
    return new Response('Bad request', { status: 400 })
  }
  const next = await doc().update((now) => {
    const top = Math.max(100, ...Object.values(now[layout]).map((m) => m.z))
    return { ...now, [layout]: { ...now[layout], [id]: { dx: clamp(dx as number), dy: clamp(dy as number), z: top + 1 } } }
  })
  return Response.json(next, noStore)
}
