/**
 * The 2026 year recap, one chapter per object on the bed.
 *
 * To fill in a chapter, edit its `when`, `caption` and `photos`. Anything left
 * as null or empty shows a dashed "coming soon" placeholder on the card, so
 * it is easy to see what is still missing. Photos go in
 * public/images/2026/chapters/ (WebP, about 1200px on the long side).
 */

/** Where an item sits on the bed, in % of the bed's width (y too, so the
 *  layout scales with the screen). r is the tilt in degrees. */
export type Spot = { x: number; y: number; w: number; r: number }

export type ChapterPhoto = { src: string; alt: string }

export type BedObject = {
  /** Cut-out image, or a drawn stand-in: 'japan-ticket', 'fantasy-card', 'film-roll'. */
  src: string
  /** Natural width / height, so the bed can reserve space before it loads. */
  aspect: number
  alt: string
  /** Phones (bed narrower than 700px) */
  narrow: Spot
  /** Tablets and desktops */
  wide: Spot
}

export type Chapter = {
  id: string
  title: string
  /** Short handwritten label next to the object on the bed */
  label: string
  when: string | null
  caption: string | null
  photos: ChapterPhoto[]
  /** How many empty photo slots to show until photos are added */
  photoSlots: number
  /** Little extras shown as handwritten notes in the chapter */
  tidbits?: string[]
  object: BedObject
}

const OBJ = '/images/2026/objects'

export const CHAPTERS: Chapter[] = [
  {
    id: 'iceland',
    title: 'Iceland',
    label: 'Iceland',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/guidebooks.webp`,
      aspect: 204 / 94,
      alt: 'Rick Steves Iceland guidebook on a stack of travel books',
      narrow: { x: 5, y: 6, w: 42, r: -8 },
      wide: { x: 3, y: 6, w: 20, r: -8 },
    },
  },
  {
    id: 'engagement',
    title: 'We got engaged',
    label: 'engaged!!',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/gift.webp`,
      aspect: 182 / 143,
      alt: 'A present wrapped in red snowflake paper',
      narrow: { x: 55, y: 3, w: 36, r: 6 },
      wide: { x: 27, y: 3, w: 15, r: 6 },
    },
  },
  {
    id: 'kilimanjaro',
    title: 'Kilimanjaro',
    label: 'Kilimanjaro',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/elf-hat.webp`,
      aspect: 156 / 270,
      alt: 'A green and yellow elf hat',
      narrow: { x: 9, y: 34, w: 24, r: -10 },
      wide: { x: 47, y: 1, w: 10, r: -8 },
    },
  },
  {
    id: 'weddings',
    title: 'Weddings',
    label: 'weddings',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    tidbits: ['Batting practice before weddings'],
    object: {
      src: `${OBJ}/champagne.webp`,
      aspect: 383 / 136,
      alt: 'A bottle of champagne',
      narrow: { x: 39, y: 40, w: 56, r: -16 },
      wide: { x: 60, y: 9, w: 26, r: -14 },
    },
  },
  {
    id: 'field-day',
    title: 'Field day birthday',
    label: 'field day bday',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/santa-hat.webp`,
      aspect: 98 / 116,
      alt: 'A red Santa hat',
      narrow: { x: 70, y: 62, w: 22, r: 12 },
      wide: { x: 89, y: 4, w: 8, r: 10 },
    },
  },
  {
    id: 'band-practice',
    title: 'Band practice',
    label: 'band practice',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/record.webp`,
      aspect: 469 / 286,
      alt: 'A Charlie Brown Christmas record',
      narrow: { x: 4, y: 80, w: 60, r: -6 },
      wide: { x: 4, y: 30, w: 27, r: -5 },
    },
  },
  {
    id: 'fantasy',
    title: 'Fantasy baseball (and football)',
    label: 'fantasy league',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 2,
    object: {
      src: 'fantasy-card',
      aspect: 200 / 280,
      alt: 'A fantasy league trading card with a baseball and a football',
      narrow: { x: 8, y: 166, w: 30, r: -6 },
      wide: { x: 88, y: 22, w: 9, r: 6 },
    },
  },
  {
    id: 'japan',
    title: 'Japan',
    label: 'Japan',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      // The Japan guidebook is buried under Iceland in every frame, so this
      // one is an illustrated stand-in for now.
      src: 'japan-ticket',
      aspect: 360 / 150,
      alt: 'A Shinkansen ticket from Tokyo to Kyoto',
      narrow: { x: 50, y: 118, w: 46, r: 5 },
      wide: { x: 36, y: 33, w: 21, r: 5 },
    },
  },
  {
    id: 'film',
    title: 'Film photography is so back',
    label: 'film is back',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: 'film-roll',
      aspect: 300 / 170,
      alt: 'A roll of 35mm film',
      narrow: { x: 48, y: 176, w: 46, r: 8 },
      wide: { x: 76, y: 45, w: 18, r: -6 },
    },
  },
  {
    id: 'florida',
    title: 'Florida',
    label: 'Florida',
    when: null,
    caption: null,
    photos: [],
    photoSlots: 3,
    object: {
      src: `${OBJ}/book.webp`,
      aspect: 161 / 148,
      alt: 'A paperback book, open face down',
      narrow: { x: 9, y: 128, w: 34, r: -12 },
      wide: { x: 63, y: 29, w: 14, r: -10 },
    },
  },
]

/** Things on the bed that aren't a chapter, for a lived-in look. */
export const DECOR: (BedObject & { id: string })[] = [
  {
    id: 'cookies',
    src: `${OBJ}/cookies.webp`,
    aspect: 164 / 96,
    alt: 'A plate of chocolate chip cookies',
    narrow: { x: 58, y: 148, w: 30, r: 4 },
    wide: { x: 40, y: 48, w: 12, r: 4 },
  },
  {
    id: 'mug',
    src: `${OBJ}/mug.webp`,
    aspect: 137 / 130,
    alt: 'A yellow mug',
    narrow: { x: 72, y: 98, w: 20, r: -8 },
    wide: { x: 52, y: 21, w: 8, r: -8 },
  },
]

/** Bed height in % of its width, per layout. */
export const BED_HEIGHT = { narrow: 232, wide: 67 }
