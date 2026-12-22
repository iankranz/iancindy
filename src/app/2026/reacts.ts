import { CHAPTERS } from './chapters'

/** Suggestions under a chapter nobody has reacted to yet. */
export const PRESETS = ['❤️', '😂', '🥹', '😮', '🎉']

/** Quick picks in the + picker. Any other emoji can be typed in. */
export const QUICK_PICKS = ['❤️', '😂', '🥹', '😮', '🎉', '🎄', '⛄️', '🥳', '😍', '👏', '🙌', '🔥', '😭', '🤯', '💯', '✨', '🍾', '🫶', '🥂', '👀', '🐶']

/** A chapter can collect at most this many different emoji. */
export const MAX_KINDS = 30

/** Counts per chapter, per emoji. Missing = 0. */
export type Reacts = Record<string, Record<string, number>>

export const CHAPTER_IDS = new Set(CHAPTERS.map((c) => c.id))

/** Exactly one emoji (one character as you'd see it, skin tones and ZWJ families included). */
export function isEmoji(e: unknown): e is string {
  if (typeof e !== 'string' || !e || e.length > 32) return false
  const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(e)]
  return parts.length === 1 && /^(\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3)/u.test(e)
}

/** First emoji in what someone typed, if any. */
export function firstEmoji(s: string): string | null {
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)) {
    if (isEmoji(segment)) return segment
  }
  return null
}

export function isReacts(v: unknown): v is Reacts {
  return (
    !!v &&
    typeof v === 'object' &&
    Object.values(v).every((c) => !!c && typeof c === 'object' && Object.values(c).every((n) => Number.isInteger(n)))
  )
}
