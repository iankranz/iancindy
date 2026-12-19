/** Something a visitor added to the public pile. */
export type PileItem = {
  id: string
  kind: 'polaroid' | 'tag' | 'object'
  /** Who added it */
  name: string
  /** Polaroid caption, gift tag message, or a line about the object */
  text: string
  /** URL of the photo or cut-out (polaroid and object only) */
  image?: string
  /** Width / height of the image, so the bed can lay it out before it loads */
  aspect?: number
  createdAt: number
}

export const LIMITS = {
  name: 40,
  text: 140,
  /** Uploaded image size cap, after the browser has shrunk it */
  imageBytes: 1_500_000,
}
