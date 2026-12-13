/**
 * The hero is a scroll story in three screens on the same car. Scroll position drives everything,
 * so the story scrubs forwards and backwards with the page.
 *   1. Your car without Armure PPF: dust, tiny stones and gravel chip the paint.
 *   2. The install: a sheet is cut from a giant roll of film and laid over the car.
 *   3. Your car with Armure PPF: the same storm, and the paint stays clean.
 *
 * Story position `u` runs from 0 to SCREENS.length: screen k covers u in [k, k + 1].
 */

export type Screen = {
  step: string
  head: string
  /** index of a headline word to colour (red without film, mustard with) */
  accent?: number
  tone?: 'bad' | 'good'
  sub: string
}

export const SCREENS: Screen[] = [
  {
    step: '01 / Without film',
    head: 'Your car without Armure PPF',
    accent: 2,
    tone: 'bad',
    sub: 'Dust, tiny stones, gravel. Every drive throws them at your paint, and every hit leaves a chip.',
  },
  {
    step: '02 / The install',
    head: 'Cut from the roll.',
    sub: 'Fresh paint, then a sheet of optically clear Armure film, cut to size and laid over every panel.',
  },
  {
    step: '03 / With Armure PPF',
    head: 'Your car with Armure PPF',
    accent: 2,
    tone: 'good',
    sub: 'Same dust, same stones, same gravel. The film takes every hit. Not a mark on the paint.',
  },
]

/** Scroll length of one screen, in viewport heights. */
export const SCREEN_VH = 100

/** Virtual length of each storm (seconds of rock flight time spread across one screen of scrolling). */
export const STORM_SECONDS = 7
/** Rocks per storm. Both storms replay the same schedule: same stones, same targets. */
export const STORM_HITS = 60

/**
 * Screen 2 phases, as fractions of that screen's scroll.
 * The roll drops in and unrolls a sheet over the car, a blade cuts it, the roll leaves,
 * the piece slides over the car and drapes onto it, then the film shader's gold sweep seals it on.
 */
export const INSTALL = {
  clearChips: [0, 0.12],
  rollIn: [0.04, 0.2],
  unroll: [0.18, 0.46],
  cut: [0.46, 0.57],
  rollOut: [0.57, 0.68],
  slide: [0.58, 0.7],
  drape: [0.66, 0.82],
  seal: [0.8, 0.97],
} as const

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
/** 0..1 progress of `q` through the window [a, b]. */
export const phase = (q: number, [a, b]: readonly [number, number]) => clamp01((q - a) / (b - a))
export const smooth = (v: number) => v * v * (3 - 2 * v)
export const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2)
