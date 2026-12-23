import { CHAPTERS } from '../../2026/chapters'

/**
 * Tells our Discord about new 2026 comments and reacts through Spuddy,
 * Ian's bot. Its /xmas/message route takes { name, message } (both
 * required, though only message is shown) and posts
 *   New activity in 2026: ${message}
 * without saving anything, so nothing shows up on the old /2023 card
 * (unlike /xmas/comment).
 *
 * Only the live site sends: previews (deploy-preview-21--…, branch--…)
 * and local dev don't, unless SPUDDY_TEST_URL points them at a stand-in
 * server. This goes by the request's host: Netlify's CONTEXT variable
 * is a build-time value and isn't there when the function runs. A slow
 * or failed Spuddy never breaks the visitor's comment or react.
 */

const SPUDDY_URL = 'https://hash.spudlocker.com/xmas/message'
const TIMEOUT_MS = 2500

const titleOf = (chapter: string) => CHAPTERS.find((c) => c.id === chapter)?.title ?? chapter

/** Visitor text goes to Discord as-is: keep it short, on one line, and unable to @-ping anyone. */
const tame = (s: string, max: number) => {
  const flat = s.replace(/\s+/g, ' ').trim()
  return (flat.length > max ? `${flat.slice(0, max - 1)}…` : flat).replace(/@/g, '@\u200b')
}

/** The live site, not a deploy preview, branch deploy or localhost. */
function isLive(req: Request) {
  const host = new URL(req.url).hostname
  return !host.includes('--') && host !== 'localhost' && host !== '127.0.0.1'
}

async function send(req: Request, name: string, message: string) {
  if (!process.env.SPUDDY_TEST_URL && !isLive(req)) return
  try {
    const res = await fetch(process.env.SPUDDY_TEST_URL || SPUDDY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, message }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) console.error('spuddy', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('spuddy', e)
  }
}

// New activity in 2026: “so cute!!” –Aunt Jo (Coby)
export const tellSpuddyComment = (req: Request, chapter: string, name: string, text: string) =>
  send(req, tame(name, 60), `“${tame(text, 300)}” –${tame(name, 60)} (${titleOf(chapter)})`)

// New activity in 2026: ⭐ react (Coby, 3 total)
export const tellSpuddyReact = (req: Request, chapter: string, emoji: string, count: number) =>
  send(req, 'someone', `${emoji} react (${titleOf(chapter)}, ${count} total)`)
