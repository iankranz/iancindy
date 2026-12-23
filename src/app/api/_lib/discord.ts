import { CHAPTERS } from '../../2026/chapters'

/**
 * Tells us in Discord when someone comments or reacts on the 2026 card.
 *
 * Set DISCORD_WEBHOOK_URL in Netlify to a webhook from the channel's
 * Integrations settings (it's a secret: never in the repo). Posts as Spuddy.
 * Without it, nothing is sent.
 *
 * A failed or slow Discord never breaks the visitor's comment or react.
 */

const TIMEOUT_MS = 2500

const titleOf = (chapter: string) => CHAPTERS.find((c) => c.id === chapter)?.title ?? chapter

/** Card link, on whichever deploy this is (Netlify sets URL / DEPLOY_PRIME_URL). */
function cardLink() {
  const base = process.env.CONTEXT === 'production' ? process.env.URL : process.env.DEPLOY_PRIME_URL
  return base ? `${base}/2026` : null
}

/** Visitors' text can't ping anyone or break out of the quote. */
const quote = (s: string) =>
  s
    .slice(0, 1500)
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n')

export async function notify(content: string) {
  const url = process.env.DISCORD_WEBHOOK_URL
  if (!url) return

  // Label anything that isn't the live site, so preview testing is obvious
  const ctx = process.env.CONTEXT
  const text = ctx && ctx !== 'production' ? `*(${ctx})* ${content}` : content

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Spuddy', content: text.slice(0, 2000), allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) console.error('discord notify', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('discord notify', e)
  }
}

const linked = (chapter: string) => {
  const link = cardLink()
  return link ? `[${titleOf(chapter)}](<${link}>)` : `**${titleOf(chapter)}**`
}

export const notifyComment = (chapter: string, name: string, text: string) =>
  notify(`💬 **${name.replace(/[*_~`|>]/g, '')}** commented on ${linked(chapter)}\n${quote(text)}`)

export const notifyReact = (chapter: string, emoji: string, count: number) =>
  notify(`${emoji} on ${linked(chapter)}${count > 1 ? ` (${count} now)` : ''}`)
