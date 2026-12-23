import { createHash, randomBytes } from 'node:crypto'
import { MAX_NAME, MAX_TEXT, type Comment } from '../../2026/comments'
import { CHAPTER_IDS } from '../../2026/reacts'
import { tellSpuddyComment } from '../_lib/spuddy'
import { noStore, readBody, sharedDoc } from '../_lib/doc'

/**
 * Comments on the 2026 chapters, shared by everyone.
 *
 *   GET → { ski: [{ id, name, text, at }], … }
 *   POST { chapter, name, text } → add one; answers { comment, token }
 *   DELETE { chapter, id, token } → the person who wrote it takes it back
 *   DELETE { chapter, id, key }   → we remove it (key = COMMENTS_ADMIN_KEY)
 *
 * Kept in Netlify Blobs (store "comments-2026"). Only a hash of each
 * comment's token is stored; the writer's browser keeps the token itself.
 */

export const dynamic = 'force-dynamic'

const PER_CHAPTER = 300

type Stored = Comment & { tokenHash: string }
type All = Record<string, Stored[]>

const isAll = (v: unknown): v is All =>
  !!v && typeof v === 'object' && Object.values(v).every((l) => Array.isArray(l))

const doc = () => sharedDoc<All>('comments-2026', 'comments', () => ({}), isAll)

const hash = (t: string) => createHash('sha256').update(t).digest('hex')

/** What visitors see: no token hashes. */
const strip = (all: All) =>
  Object.fromEntries(
    Object.entries(all).map(([ch, list]) => [ch, list.map(({ id, name, text, at }) => ({ id, name, text, at }))])
  )

/** Trim, squash runs of blank lines, cap the length. */
const clean = (s: unknown, max: number) =>
  typeof s === 'string'
    ? s
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, max)
    : ''

export async function GET() {
  return Response.json(strip(await doc().get()), noStore)
}

export async function POST(req: Request) {
  const b = await readBody(req)
  const chapter = b?.chapter
  const name = clean(b?.name, MAX_NAME).replace(/\s+/g, ' ')
  const text = clean(b?.text, MAX_TEXT)
  if (typeof chapter !== 'string' || !CHAPTER_IDS.has(chapter) || !name || !text) {
    return new Response('Bad request', { status: 400 })
  }
  const token = randomBytes(18).toString('base64url')
  const comment: Comment = { id: randomBytes(6).toString('base64url'), name, text, at: Date.now() }
  let full = false
  const all = await doc().update((now) => {
    const list = now[chapter] ?? []
    full = list.length >= PER_CHAPTER
    return full ? now : { ...now, [chapter]: [...list, { ...comment, tokenHash: hash(token) }] }
  })
  if (full) return new Response('This chapter is full of comments', { status: 409 })
  await tellSpuddyComment(req, chapter, name, text)
  return Response.json({ comment, token, all: strip(all) }, noStore)
}

export async function DELETE(req: Request) {
  const b = await readBody(req)
  const { chapter, id, token, key } = b ?? {}
  if (typeof chapter !== 'string' || typeof id !== 'string') return new Response('Bad request', { status: 400 })
  const admin = !!process.env.COMMENTS_ADMIN_KEY && key === process.env.COMMENTS_ADMIN_KEY
  const allowed = (c: Stored) => admin || (typeof token === 'string' && hash(token) === c.tokenHash)
  let denied = false
  const all = await doc().update((now) => {
    const list = now[chapter] ?? []
    const c = list.find((x) => x.id === id)
    if (!c) return now
    if (!allowed(c)) {
      denied = true
      return now
    }
    return { ...now, [chapter]: list.filter((x) => x.id !== id) }
  })
  if (denied) return new Response('Not yours', { status: 403 })
  return Response.json(strip(all), noStore)
}
