import { CHAPTERS } from '../../2026/chapters'

/**
 * Tells our Discord about new 2026 comments and reacts through Spuddy,
 * Ian's bot, using the 2024 quiz endpoint. Spuddy posts
 *   "Someone just finished the holiday quiz and got: <result>"
 * with `result` exactly as sent, so each line below is worded to read
 * after that prefix. (Not the 2023 comment endpoint: that one also shows
 * up in the old /2023 card's comment list.)
 *
 * If Ian adds a 2026 endpoint, change SPUDDY_URL and payload() only.
 *
 * Only the live site sends; previews and local dev don't (unless
 * SPUDDY_TEST_URL points them at a stand-in server). A slow or failed
 * Spuddy never breaks the visitor's comment or react.
 */

const SPUDDY_URL = 'https://hash.spudlocker.com/xmas/quiz'
const TIMEOUT_MS = 2500

const payload = (line: string) => ({ result: line, answers: [] })

const titleOf = (chapter: string) => CHAPTERS.find((c) => c.id === chapter)?.title ?? chapter

/** Visitor text goes to Discord as-is: keep it short, on one line, and unable to @-ping anyone. */
const tame = (s: string, max: number) => {
  const flat = s.replace(/\s+/g, ' ').trim()
  return (flat.length > max ? `${flat.slice(0, max - 1)}…` : flat).replace(/@/g, '@\u200b')
}

async function send(line: string) {
  if (process.env.CONTEXT !== 'production' && !process.env.SPUDDY_TEST_URL) return
  try {
    const res = await fetch(process.env.SPUDDY_TEST_URL || SPUDDY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload(line)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) console.error('spuddy', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('spuddy', e)
  }
}

// "Someone just finished the holiday quiz and got: 💬 a comment from Aunt Jo on Ski season (2026 card): “so cute!!”"
export const tellSpuddyComment = (chapter: string, name: string, text: string) =>
  send(`💬 a comment from ${tame(name, 60)} on ${titleOf(chapter)} (2026 card): “${tame(text, 300)}”`)

// "Someone just finished the holiday quiz and got: a ❤️ react on Coby (2026 card, 3 now)"
export const tellSpuddyReact = (chapter: string, emoji: string, count: number) =>
  send(`a ${emoji} react on ${titleOf(chapter)} (2026 card${count > 1 ? `, ${count} now` : ''})`)
