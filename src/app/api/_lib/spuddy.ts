import { CHAPTERS } from '../../2026/chapters'

/**
 * Tells our Discord about new 2026 comments and reacts through Spuddy,
 * Ian's bot. Its /xmas/message route takes { name, message } (both
 * required, though only message is shown) and posts
 *   New activity in 2026: ${message}
 * without saving anything, so nothing shows up on the old /2023 card
 * (unlike /xmas/comment).
 *
 * Only the live site sends; previews and local dev don't (unless
 * SPUDDY_TEST_URL points them at a stand-in server). A slow or failed
 * Spuddy never breaks the visitor's comment or react.
 */

const SPUDDY_URL = 'https://hash.spudlocker.com/xmas/message'
const TIMEOUT_MS = 2500

const titleOf = (chapter: string) => CHAPTERS.find((c) => c.id === chapter)?.title ?? chapter

/** Visitor text goes to Discord as-is: keep it short, on one line, and unable to @-ping anyone. */
const tame = (s: string, max: number) => {
  const flat = s.replace(/\s+/g, ' ').trim()
  return (flat.length > max ? `${flat.slice(0, max - 1)}…` : flat).replace(/@/g, '@\u200b')
}

async function send(name: string, message: string) {
  if (process.env.CONTEXT !== 'production' && !process.env.SPUDDY_TEST_URL) return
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

// New activity in 2026: Aunt Jo commented on Ski season: "so cute!!"
export const tellSpuddyComment = (chapter: string, name: string, text: string) =>
  send(tame(name, 60), `${tame(name, 60)} commented on ${titleOf(chapter)}: "${tame(text, 300)}"`)

// New activity in 2026: ❤️ react on Coby (3 now)
export const tellSpuddyReact = (chapter: string, emoji: string, count: number) =>
  send('someone', `${emoji} react on ${titleOf(chapter)}${count > 1 ? ` (${count} now)` : ''}`)
