import { CHAPTER_IDS, isEmoji, isReacts, MAX_KINDS, type Reacts } from '../../2026/reacts'
import { noStore, readBody, sharedDoc } from '../_lib/doc'
import { tellSpuddyReact } from '../_lib/spuddy'

/**
 * Emoji reactions on the 2026 chapters, shared by everyone.
 *
 *   GET → { ski: { "❤️": 4, "😂": 1 }, … }
 *   POST { chapter, emoji, on: bool } → add or take back one reaction
 *     (any single emoji; a chapter holds at most MAX_KINDS different ones)
 *
 * Kept in Netlify Blobs (store "reacts-2026"). Who reacted isn't stored;
 * each browser remembers its own so it can take one back.
 */

export const dynamic = 'force-dynamic'

const doc = () => sharedDoc<Reacts>('reacts-2026', 'reacts', () => ({}), isReacts)

export async function GET() {
  return Response.json(await doc().get(), noStore)
}

export async function POST(req: Request) {
  const b = await readBody(req)
  if (!b || typeof b.chapter !== 'string' || !CHAPTER_IDS.has(b.chapter) || !isEmoji(b.emoji) || typeof b.on !== 'boolean') {
    return new Response('Bad request', { status: 400 })
  }
  const { chapter, emoji, on } = b as { chapter: string; emoji: string; on: boolean }
  let full = false
  const next = await doc().update((now) => {
    const counts = { ...now[chapter] }
    full = on && !(emoji in counts) && Object.keys(counts).length >= MAX_KINDS
    if (full) return now
    const n = Math.max(0, (counts[emoji] ?? 0) + (on ? 1 : -1))
    // An emoji leaves the row when nobody's using it any more
    if (n === 0) delete counts[emoji]
    else counts[emoji] = n
    return { ...now, [chapter]: counts }
  })
  if (full) return new Response('Too many different emoji here', { status: 409 })
  // Only new reactions; someone taking one back isn't news
  if (on) await tellSpuddyReact(req, chapter, emoji, next[chapter]?.[emoji] ?? 1)
  return Response.json(next, noStore)
}
