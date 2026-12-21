import { CHAPTERS } from './chapters'

/** The reactions on offer under every chapter, in order. */
export const EMOJIS = ['❤️', '😂', '🥹', '😮', '🎉'] as const
export type Emoji = (typeof EMOJIS)[number]

/** Counts per chapter, per emoji. Missing = 0. */
export type Reacts = Record<string, Partial<Record<Emoji, number>>>

export const CHAPTER_IDS = new Set(CHAPTERS.map((c) => c.id))
export const isEmoji = (e: unknown): e is Emoji => EMOJIS.includes(e as Emoji)

export function isReacts(v: unknown): v is Reacts {
  return (
    !!v &&
    typeof v === 'object' &&
    Object.values(v).every(
      (c) => !!c && typeof c === 'object' && Object.entries(c).every(([e, n]) => isEmoji(e) && Number.isInteger(n))
    )
  )
}
