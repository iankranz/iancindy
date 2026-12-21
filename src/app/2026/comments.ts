/** A visitor's note on a chapter, as everyone sees it. */
export type Comment = { id: string; name: string; text: string; at: number }

export const MAX_NAME = 40
export const MAX_TEXT = 500

export function isCommentList(v: unknown): v is Comment[] {
  return (
    Array.isArray(v) &&
    v.every(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        typeof c.text === 'string' &&
        Number.isFinite(c.at)
    )
  )
}

export function isComments(v: unknown): v is Record<string, Comment[]> {
  return !!v && typeof v === 'object' && Object.values(v).every(isCommentList)
}
