import { CHAPTERS } from '../../2026/chapters'

/**
 * Passes each new 2026 comment to Spuddy, Ian's bot, the same way the 2023
 * card did (POST { name, message } to /xmas/comment), so it shows up in our
 * Discord.
 *
 * Note: Spuddy keeps one comment list, so these also appear in the comment
 * list on the archived /2023 card. The message starts with the chapter so
 * they're easy to tell apart there.
 *
 * Only the live site sends; previews and local dev don't (unless
 * SPUDDY_TEST_URL points them at a stand-in server). A slow or failed
 * Spuddy never breaks the visitor's comment.
 */

const SPUDDY_COMMENT_URL = 'https://hash.spudlocker.com/xmas/comment'
const TIMEOUT_MS = 2500

const titleOf = (chapter: string) => CHAPTERS.find((c) => c.id === chapter)?.title ?? chapter

export async function tellSpuddy(chapter: string, name: string, text: string) {
  if (process.env.CONTEXT !== 'production' && !process.env.SPUDDY_TEST_URL) return
  try {
    const res = await fetch(process.env.SPUDDY_TEST_URL || SPUDDY_COMMENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, message: `[2026 card · ${titleOf(chapter)}] ${text}` }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) console.error('spuddy', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('spuddy', e)
  }
}
