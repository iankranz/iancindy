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

/** caption: an optional line shown under the photo in the chapter's slideshow. */
export type ChapterPhoto = { src: string; alt: string; caption?: string }

/** A titled run of photos inside a chapter, e.g. one wedding each. */
export type PhotoGroup = { title: string; photos: ChapterPhoto[] }

export type BedObject = {
  /** Cut-out or rendered image, shot from above so it lies flat on the bed. */
  src: string
  /** Natural width / height, so the bed can reserve space before it loads. */
  aspect: number
  alt: string
  /** Phones (screens narrower than 700px; the canvas is 400px wide) */
  narrow: Spot
  /** Tablets and desktops (the canvas is 1200px wide) */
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
  /** Optional titled groups, shown after `photos` */
  photoGroups?: PhotoGroup[]
  /** How many empty photo slots to show until photos are added */
  photoSlots: number
  /** Little extras shown as handwritten notes in the chapter */
  tidbits?: string[]
  object: BedObject
}

const OBJ = '/images/2026/objects'
const PH = '/images/2026/chapters'

export const CHAPTERS: Chapter[] = [
  {
    id: 'ski',
    title: 'Ski season',
    label: 'skiing',
    when: null,
    caption: 'We did some light skiing this year on a small slope in Wisconsin and at Hunter Mountain in NY. Cindy also took a trip to Whistler and Killington, VT.',
    photos: [
      { src: `${PH}/ski/05.webp`, alt: 'The whole ski crew under snowy trees on a bluebird day' },
      { src: `${PH}/ski/01.webp`, alt: 'Cindy and friends on skis above the clouds' },
      { src: `${PH}/ski/02.webp`, alt: 'Cindy and a friend in helmets and goggles at the lodge' },
      { src: `${PH}/ski/03.webp`, alt: 'Riding the chairlift on a bluebird day' },
      { src: `${PH}/ski/04.webp`, alt: 'Ian, Cindy and family on skis at the bottom of the hill' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/lift-ticket.webp`,
      aspect: 248 / 380,
      alt: 'A lift ticket on a wire wicket',
      narrow: { x: 82.2, y: -102.4, w: 20, r: 14 },
      wide: { x: 13.7, y: 19.2, w: 9.5, r: 24 },
    },
  },
  {
    id: 'iceland',
    title: 'Iceland',
    label: 'Iceland',
    when: 'April',
    caption: 'We took a trip with our friends Annie and Zac to see volcanoes, black sand beaches, lagoons, glaciers, the Northern Lights, puffins, and more! Ask us about our ferry trip from hell.',
    photos: [
      { src: `${PH}/iceland/02.webp`, alt: 'Ian and Cindy in front of the Gerðuberg basalt columns' },
      { src: `${PH}/iceland/03.webp`, alt: 'Ian and Cindy at Búðir black church' },
      { src: `${PH}/iceland/04.webp`, alt: 'Selfie with friends at Öxarárfoss waterfall' },
      { src: `${PH}/iceland/05.webp`, alt: 'Selfie with friends at Jökulsárlón glacier lagoon' },
      { src: `${PH}/iceland/06.webp`, alt: 'The group above Heimaey in the Westman Islands' },
      { src: `${PH}/iceland/07.webp`, alt: 'Selfie with friends at Hallgrímskirkja' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/iceland-book.webp`,
      aspect: 283 / 380,
      alt: 'Rick Steves Iceland guidebook',
      narrow: { x: -25, y: -67, w: 31, r: 12 },
      wide: { x: 19.7, y: -3.7, w: 13, r: -8 },
    },
  },
  {
    id: 'engagement',
    title: 'We’re engaged!!',
    label: 'engaged!!',
    when: null,
    caption: 'We got engaged this year (in Iceland)! Cindy did a great job designing the ring; Ian executed a great surprise.',
    photos: [
      { src: `${PH}/engagement/02.webp`, alt: 'Cindy shows off the ring in Iceland' },
      { src: `${PH}/engagement/03.webp`, alt: 'A champagne toast at home' },
      { src: `${PH}/engagement/04.webp`, alt: 'The ring in its box' },
      { src: `${PH}/engagement/05.webp`, alt: 'The first sketch of the ring' },
      { src: `${PH}/engagement/06.webp`, alt: 'Renders of the ring design' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/ring-box.webp`,
      aspect: 273 / 380,
      alt: 'The engagement ring in its open linen box',
      narrow: { x: 27, y: -11.2, w: 24, r: 6 },
      wide: { x: 39.5, y: -14.6, w: 12, r: 6 },
    },
  },
  {
    id: 'kilimanjaro',
    title: 'Kilimanjaro',
    label: 'Kilimanjaro',
    when: 'October',
    caption: 'Cindy climbed Kilimanjaro with a group of friends (in honor of Christina and Philip’s engagement). Bucket list moment!!',
    photos: [
      { src: `${PH}/kilimanjaro/03.webp`, alt: 'The group at the Uhuru Peak sign' },
      { src: `${PH}/kilimanjaro/02.webp`, alt: 'Cindy above the clouds at sunrise' },
      { src: `${PH}/kilimanjaro/04.webp`, alt: 'Cindy with her mug in the tent' },
      { src: `${PH}/kilimanjaro/05.webp`, alt: 'Tea time at camp with the Altezza mugs' },
      { src: `${PH}/kilimanjaro/01.webp`, alt: 'Cindy laughing with the Altezza bunny in the tent' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/kilimanjaro.webp`,
      aspect: 435 / 339,
      alt: 'Kilimanjaro summit medal next to Cindy’s yellow Altezza camp mug',
      narrow: { x: 70, y: 3.8, w: 34, r: -6 },
      wide: { x: 53.2, y: -12.7, w: 15.6, r: -6 },
    },
  },
  {
    id: 'weddings',
    title: 'Weddings',
    label: 'weddings',
    when: null,
    caption: 'We celebrated with our friends in Michigan, Massachusetts (twice), and on Long Island.',
    photos: [],
    photoGroups: [
      { title: 'Anya & Jake', photos: [{ src: `${PH}/weddings/01.webp`, alt: 'The group at Anya and Jake’s wedding' }, { src: `${PH}/weddings/02.webp`, alt: 'Bridesmaids with the bride' }] },
      { title: 'Austin & Morgan', photos: [{ src: `${PH}/weddings/03.webp`, alt: 'Ian walks down the aisle' }, { src: `${PH}/weddings/04.webp`, alt: 'The reception tent' }, { src: `${PH}/weddings/05.webp`, alt: 'The wedding party lines up' }] },
      { title: 'Arthur & Julia', photos: [{ src: `${PH}/weddings/06.webp`, alt: 'Ian and Cindy with glow sticks on the dance floor' }, { src: `${PH}/weddings/07.webp`, alt: 'Friends with the bride and groom' }] },
      { title: 'Joe & Steph', photos: [{ src: `${PH}/weddings/08.webp`, alt: 'Friends dressed up at Joe and Steph’s wedding' }] },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/champagne.webp`,
      aspect: 492 / 275,
      alt: 'A bottle of Veuve Clicquot',
      narrow: { x: 72.9, y: 52.3, w: 51, r: -26 },
      wide: { x: -10.3, y: -18.1, w: 19.6, r: -6 },
    },
  },
  {
    id: 'field-day',
    title: 'Field day birthday',
    label: 'field day bday',
    when: 'May',
    caption: 'Ian threw a joint birthday party with Ziwei for their 29th to show off their athleticism. Activities included a home run derby, frisbee/softball distance throw, pickup softball, and the eating of many sandwiches.',
    photos: [
      { src: `${PH}/field-day/01.webp`, alt: 'Field day under the Queensboro Bridge' },
      { src: `${PH}/field-day/02.webp`, alt: 'Friends gathered for field day by the ball fields' },
      { src: `${PH}/field-day/03.webp`, alt: 'Friends gathered around a KanJam can at field day' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/field-day.webp`,
      aspect: 570 / 526,
      alt: 'An orange Ultra-Star frisbee and a Clincher softball',
      narrow: { x: -1.1, y: 28.2, w: 44, r: 6 },
      wide: { x: -7.5, y: -1.7, w: 20.4, r: 6 },
    },
  },
  {
    id: 'band-practice',
    title: 'Band practice',
    label: 'band practice',
    when: null,
    caption: 'We’ve been jamming! Ian plays guitar, Cindy on the keys and sometimes bass, Keo on guitar/bass, and Ziwei on the drums.',
    photos: [
      { src: `${PH}/band-practice/01.webp`, alt: 'Jamming in the studio' },
      { src: `${PH}/band-practice/02.webp`, alt: 'The practice room with keys, drums and guitars' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/drumsticks.webp`,
      aspect: 656 / 168,
      alt: 'A pair of hickory drumsticks',
      narrow: { x: 25.5, y: 90.7, w: 52, r: -2 },
      wide: { x: 70, y: 28.2, w: 23.5, r: -14 },
    },
  },
  {
    id: 'ian-solo',
    title: 'Ian’s solo adventures',
    label: 'Ian solo',
    when: null,
    caption:
      'Ian took a trip home to hang out at the lake with his family and go to the Bristol Renaissance Faire. He also took a quick trip to Pennsylvania for Joe’s bachelor party.',
    photos: [
      { src: `${PH}/ian-solo/01.webp`, alt: 'Ian and family on a pontoon boat on the lake' },
      { src: `${PH}/ian-solo/02.webp`, alt: 'The family on the deck by the lake' },
      { src: `${PH}/ian-solo/03.webp`, alt: 'Crowds by the stage at the Renaissance fair' },
      { src: `${PH}/ian-solo/04.webp`, alt: 'Watching a show at the Renaissance fair' },
      { src: `${PH}/ian-solo/05.webp`, alt: 'Friends at Joe’s bachelor party, holding one of the guys sideways in the backyard' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/coin-pouch.webp`,
      aspect: 800 / 716,
      alt: 'A leather coin pouch spilling gold and silver pirate coins',
      narrow: { x: -35.9, y: 40.8, w: 34, r: -4 },
      wide: { x: 71, y: -3.8, w: 15, r: -4 },
    },
  },
  {
    id: 'softball',
    title: 'Softball',
    label: 'softball',
    when: null,
    caption: 'Our softball team finally won a game!! Two, actually. We’re on the come-up, just gotta keep practicing.',
    photos: [
      { src: `${PH}/softball/01.webp`, alt: 'The Volo softball team, with Coby' },
      { src: `${PH}/softball/02.webp`, alt: 'The team after a night game' },
      { src: `${PH}/softball/03.webp`, alt: 'Ian swinging away at the batting cages' },
      { src: `${PH}/softball/04.webp`, alt: 'The softball team around a table at Shannon Pot' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/bat-gloves.webp`,
      aspect: 387 / 500,
      alt: 'A softball bat and two gloves',
      narrow: { x: -49.6, y: -28.3, w: 44, r: -19 },
      wide: { x: 27.9, y: 8.5, w: 21, r: -31 },
    },
  },
  {
    id: 'baseball',
    title: 'Baseball season',
    label: 'baseball',
    when: null,
    caption: '2026 was the year of baseball — we joined a fantasy team and went to almost a dozen MLB games. Mostly Mets games.',
    photos: [
      { src: `${PH}/baseball/02.webp`, alt: 'Selfie at Citi Field' },
      { src: `${PH}/baseball/01.webp`, alt: 'Cindy with a helmet sundae at Citi Field' },
      { src: `${PH}/baseball/03.webp`, alt: 'Bundled up for a cold game' },
      { src: `${PH}/baseball/04.webp`, alt: 'On the field at Citi Field' },
      { src: `${PH}/baseball/05.webp`, alt: 'Friends in Mets caps in the stands at Citi Field' },
      { src: `${PH}/baseball/06.webp`, alt: 'Three friends on the field at Citi Field' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/soto-bobblehead.webp`,
      aspect: 335 / 392,
      alt: 'A Juan Soto trading card bobblehead',
      narrow: { x: 11.1, y: -94.1, w: 31, r: -24 },
      wide: { x: 47.3, y: 11, w: 14, r: -9 },
    },
  },
  {
    id: 'japan',
    title: 'Japan',
    label: 'Japan',
    when: null,
    caption: 'We went with our friends Nikhil and Deal to Japan. It was our first time there!! Delicious food, good company, and amazing culture.',
    photos: [
      { src: `${PH}/japan/04.webp`, alt: 'Selfie in the torii tunnel at Fushimi Inari' },
      { src: `${PH}/japan/05.webp`, alt: 'At the Fushimi Inari gate' },
      { src: `${PH}/japan/01.webp`, alt: 'Selfie by a garden in Kyoto' },
      { src: `${PH}/japan/03.webp`, alt: 'Dinner with friends in Japan' },
      { src: `${PH}/japan/02.webp`, alt: 'Looking up into a mirrored ceiling' },
      { src: `${PH}/japan/06.webp`, alt: 'Cheerleaders and a packed crowd at a college baseball game at Jingu Stadium in Tokyo' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/japan-book.webp`,
      aspect: 355 / 408,
      alt: 'Moon Japan guidebook',
      narrow: { x: -15.6, y: -14.3, w: 34, r: -12 },
      wide: { x: 63.5, y: 8.7, w: 14, r: -15 },
    },
  },
  {
    id: 'florida',
    title: 'Marco Island',
    label: 'Marco Island',
    when: 'November',
    caption: 'In honor of Steve’s (Ian’s dad) 60th birthday, the Kranz family met up in Florida for a beach-y Thanksgiving.',
    photos: [
      { src: `${PH}/florida/01.webp`, alt: 'Lunch on the dock with family, shot on film' },
      { src: `${PH}/florida/02.webp`, alt: 'Shells from the beach laid out on a towel' },
      { src: `${PH}/florida/03.webp`, alt: 'Cindy hugs Ian from behind on a beach chair, shot on black-and-white film' },
      { src: `${PH}/florida/04.webp`, alt: 'Family on a pontoon boat, shot on film' },
      { src: `${PH}/florida/06.webp`, alt: 'Steve throws his arms up under gold Happy Birthday balloons, shot on film' },
      { src: `${PH}/florida/05.webp`, alt: 'Celebrating a 60th birthday with gold 60 balloons' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/shell.webp`,
      aspect: 380 / 243,
      alt: 'A conch shell from the beach',
      narrow: { x: 48.7, y: -65.9, w: 20, r: 14 },
      wide: { x: 25.9, y: -28.2, w: 9.4, r: -18 },
    },
  },
  {
    id: 'coby',
    title: 'Coby',
    label: 'Coby',
    when: null,
    caption: 'Cindy’s family dog, Coby, came to hang out for a couple months and we got to practice being dog owners. He’s a 13 year old papillon :-)',
    photos: [
      { src: `${PH}/coby/01.webp`, alt: 'Coby in a corn maze face cutout' },
      { src: `${PH}/coby/02.webp`, alt: 'Coby on a bench by the river' },
      { src: `${PH}/coby/03.webp`, alt: 'Coby wrapped in a towel after a bath' },
      { src: `${PH}/coby/04.webp`, alt: 'Ian walking Coby down a Brooklyn sidewalk' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/coby.webp`,
      aspect: 807 / 573,
      alt: 'Coby, asleep',
      narrow: { x: 67, y: -42.8, w: 60, r: -4 },
      wide: { x: 76.4, y: -24.1, w: 29, r: -6 },
    },
  },
  {
    id: 'rascal',
    title: 'Rascal',
    label: 'Rascal',
    when: null,
    caption: 'This year Ian’s family cat, Rascal, passed away at the age of 18 years. Though sad to lose such a great cat, the Kranz family is happy to have so many fond memories (and cute photos!) of Rascal throughout the years.',
    photos: [
      { src: `${PH}/rascal/01.webp`, alt: 'Rascal, a brown tabby, lounging on a fleece blanket on the couch next to a yellow banana toy' },
      { src: `${PH}/rascal/02.webp`, alt: 'Ian cradling Rascal in the basement' },
      { src: `${PH}/rascal/03.webp`, alt: 'Close-up of Rascal looking up from the couch' },
      { src: `${PH}/rascal/04.webp`, alt: 'Rascal asleep, chin resting on the yellow banana toy' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/rascal.webp`,
      aspect: 1100 / 720,
      alt: 'Rascal curled up asleep with angel wings and a halo',
      narrow: { x: 40.4, y: 34.5, w: 42.5, r: -4 },
      wide: { x: 91.7, y: 0.9, w: 19.5, r: -4 },
    },
  },
  {
    id: 'odds-ends',
    title: 'Odds and ends',
    label: 'odds & ends',
    when: null,
    caption: 'Some extra moments that brought us joy :-)',
    photos: [
      { src: `${PH}/odds-ends/03.webp`, alt: 'Cindy grinning with a coffee on a quick stop in Banff', caption: 'A quick stop in Banff for Cindy' },
      { src: `${PH}/odds-ends/01.webp`, alt: 'Friends stretching hand-pulled noodles together at home', caption: 'Hand-pulled noodle night' },
      { src: `${PH}/odds-ends/04.webp`, alt: 'Friends crowded together at a party under big black balloons, shot on film', caption: 'Flex reunion at Rebecca’s bday party' },
      { src: `${PH}/odds-ends/05.webp`, alt: 'A selfie in the Gershwin Theatre balcony with a Wicked Playbill', caption: 'Wicked on Broadway' },
      { src: `${PH}/odds-ends/06.webp`, alt: 'Three friends smiling on a bench on a string-lit street at night, sharing a bubble waffle', caption: 'Cindy with Maurene and Sarah in SF' },
      { src: `${PH}/odds-ends/07.webp`, alt: 'Five family members of three generations gathered on a covered porch', caption: 'The Qian side of Cindy’s family' },
      { src: `${PH}/odds-ends/08.webp`, alt: 'Ian in a yellow apron raising a cup of Chianti beside a plate of bruschetta', caption: 'Italian cooking class' },
      { src: `${PH}/odds-ends/09.webp`, alt: 'Throwing a shaka next to a street kiosk reading Congrats New York Knicks, 2026 NBA Champions', caption: 'Knicks in 5' },
      { src: `${PH}/odds-ends/10.webp`, alt: 'Friends clinking glasses over a home-cooked spread of mapo tofu, cucumbers, steamed fish and dumplings', caption: 'Chinese New Year' },
      { src: `${PH}/odds-ends/11.webp`, alt: 'Friends bundled in parkas taking a selfie in a snowy park', caption: 'Snow day' },
      { src: `${PH}/odds-ends/12.webp`, alt: 'Ian at a grill on a rooftop deck with the Manhattan skyline behind', caption: 'Grilling on the roof' },
      { src: `${PH}/odds-ends/13.webp`, alt: 'Three friends on a ferry deck with the Brooklyn Bridge behind them', caption: 'Matt and Emily visit NY' },
    ],
    photoSlots: 0,
    object: {
      src: `${OBJ}/odds-ends.webp`,
      aspect: 620 / 540,
      alt: 'A loose pile of snapshots',
      narrow: { x: 102.2, y: -2.5, w: 42, r: 4 },
      wide: { x: 42.3, y: 36.6, w: 23, r: 4 },
    },
  },
]

/** Things on the bed that aren't a chapter, for a lived-in look. */
export const DECOR: (BedObject & { id: string })[] = []

/** Things on the bed that go somewhere instead of opening a chapter. */
export type BedLink = BedObject & {
  id: string
  label: string
  /** A page to open, or 'front-door' to bring back the welcome flipbook */
  to: string
}

export const LINKS: BedLink[] = [
  {
    id: 'card-2023',
    label: '2023 card',
    to: '/2023',
    src: `${OBJ}/card-2023.webp`,
    aspect: 760 / 557,
    alt: 'Our 2023 holiday card',
    narrow: { x: 40.5, y: 135.7, w: 37, r: -4 },
    wide: { x: -3.6, y: 37.4, w: 18, r: -4 },
  },
  {
    id: 'card-2024',
    label: '2024 card',
    to: '/2024',
    src: `${OBJ}/card-2024.webp`,
    aspect: 547 / 760,
    alt: 'Our 2024 holiday card',
    narrow: { x: 82.3, y: 131.1, w: 26, r: 5 },
    wide: { x: 10, y: 46.3, w: 12.5, r: 5 },
  },
  {
    id: 'card-2025',
    label: '2025 card',
    to: '/2025',
    src: `${OBJ}/card-2025.webp`,
    aspect: 559 / 760,
    alt: 'Our 2025 holiday card',
    narrow: { x: 111.7, y: 121.9, w: 26, r: -3 },
    wide: { x: 32.7, y: 57.3, w: 12.5, r: -3 },
  },
  {
    id: 'polaroid-2026',
    label: 'this year’s card',
    to: 'front-door',
    src: `${OBJ}/polaroid-2026.webp`,
    aspect: 467 / 560,
    alt: 'A polaroid of this year’s card photo. Shows the welcome again',
    narrow: { x: -6.7, y: 96.5, w: 28, r: 6 },
    wide: { x: 45.7, y: 60.1, w: 11, r: 6 },
  },
]

/** Bed height in % of its width. */
export const BED_HEIGHT = { narrow: 215, wide: 96 }
