import { CHAPTER_IDS, isEmoji, isReacts, type Reacts } from '../../2026/reacts'
import { noStore, readBody, sharedDoc } from '../_lib/doc'

/**
 * Emoji reactions on the 2026 chapters, shared by everyone.
 *
 *   GET → { ski: { "❤️": 4, "😂": 1 }, … }
 *   POST { chapter, emoji, on: bool } → add or take back one reaction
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
  const { chapter, emoji, on } = b as { chapter: string; emoji: typeof b.emoji & string; on: boolean }
  const next = await doc().update((now) => {
    const counts = { ...now[chapter] }
    counts[emoji] = Math.max(0, (counts[emoji] ?? 0) + (on ? 1 : -1))
    return { ...now, [chapter]: counts }
  })
  return Response.json(next, noStore)
}
