/** The shared string of lights. Index i is bulb i along the strand. */
export const BULB_COUNT = 30

/** Classic C9 colours, repeating along the strand. */
export const BULB_COLORS = ['#ff3b30', '#2ecc71', '#2f7dff', '#ffb020', '#ff5fa8', '#ffe14d']

/** '1' = on. Everything starts lit. */
export const ALL_ON = '1'.repeat(BULB_COUNT)

export function isLights(s: unknown): s is string {
  return typeof s === 'string' && s.length === BULB_COUNT && /^[01]+$/.test(s)
}
