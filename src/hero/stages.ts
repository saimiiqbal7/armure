/**
 * The hero is a scroll story in three screens on the same car. Scroll position drives everything,
 * so the story scrubs forwards and backwards with the page.
 *   1. Your car without Armure PPF: dust, tiny stones and gravel chip the paint.
 *   2. The install: a sheet is cut from a giant roll of film and laid over the car.
 *   3. Your car with Armure PPF: the same storm, and the paint stays clean.
 *
 * Story position `u` runs from 0 to SCREENS.length: screen k covers u in [k, k + 1].
 */

/**
 * The intro: what the visitor sees before scrolling (car parked, no stones).
 * Swap the headline here. Alternatives:
 *   'Your paint, untouched.'
 *   'Built to take the hit.'
 */
export const INTRO_HEADLINE = 'Invisible armour for your paint.'

export const INTRO = {
  eyebrow: 'Armure Paint Protection Film',
  headline: INTRO_HEADLINE,
  sub: 'Self-healing paint protection film, installed by certified Armure partners across Pakistan.',
}

/**
 * Text timing at the top of the hero, in story position u (screen 1 is u 0..1).
 * The intro fades out as soon as scrolling starts; act 1's text fades in as the first stones hit
 * (the first impact is at u ~0.05) and out before act 2's panel arrives.
 */
export const INTRO_OUT = [0.004, 0.04] as const
export const ACT1_IN = [0.045, 0.1] as const
export const ACT1_OUT = [0.72, 0.88] as const

/**
 * Screen 2's first beat: after the rewind, raw TPU pellets stream in and condense into the film roll.
 * Shown as its own text panel before screen 2's install text.
 */
export const RAW_MATERIAL = {
  head: 'Made from premium TPU.',
  /** index of the word coloured gold */
  accent: 2,
  sub: 'Our film starts as raw TPU from Huntsman, BASF, Lubrizol, Ashland, Argotec and Mitsui Chemicals.',
}

export type Screen = {
  head: string
  /** index of a headline word to colour (red without film, mustard with) */
  accent?: number
  tone?: 'bad' | 'good'
  sub: string
}

export const SCREENS: Screen[] = [
  {
    head: 'Every drive chips your paint.',
    accent: 2,
    tone: 'bad',
    sub: 'Dust, grit and gravel hit the front of your car at road speed. Each one leaves its mark.',
  },
  {
    head: 'Cut from the roll. Sealed to the car.',
    sub: 'A sheet of optically clear Armure film, cut to size and laid over every panel.',
  },
  {
    head: 'Same stones. Zero chips.',
    accent: 2,
    tone: 'good',
    sub: 'Same dust, same stones, same gravel. The film takes every hit, and the paint underneath stays clean.',
  },
]

/** Scroll length of one screen, in viewport heights. */
export const SCREEN_VH = 100

/**
 * Screen 1: the car drives in from the left and pulls up in the middle while the stones hit it.
 * It starts `from` metres behind its resting spot (along its own axis, +x is forwards) and stops at
 * story position `stopAt`, slowing as it arrives. The camera follows part of the way (`follow`).
 */
export const DRIVE = { from: -5.5, stopAt: 0.8, follow: 0.7, followPortrait: 0.8 }

/** Car position along x for story position u (0 from screen 2 on). */
export const driveX = (u: number) => {
  const q = clamp01(u / DRIVE.stopAt)
  return DRIVE.from * (1 - q) * (1 - q)
}

/** Virtual length of each storm (seconds of rock flight time spread across one screen of scrolling). */
export const STORM_SECONDS = 7
/** Rocks per storm. Both storms replay the same schedule: same stones, same targets. */
export const STORM_HITS = 60

/**
 * Screen 2 phases, as fractions of that screen's scroll.
 * First a rewind: screen 1's storm plays backwards (stones lift off the paint, chips vanish), back to fresh paint.
 * Then raw TPU pellets stream in and condense into the roll (`form`; the roll grows over the second half),
 * the roll unrolls a sheet over the car, a blade cuts it, the roll leaves,
 * the piece slides over the car and drapes onto it, and the film shader's gold sweep seals it on.
 */
export const INSTALL = {
  rewind: [0, 0.14],
  form: [0.12, 0.38],
  unroll: [0.37, 0.55],
  cut: [0.55, 0.63],
  rollOut: [0.63, 0.72],
  slide: [0.64, 0.74],
  drape: [0.7, 0.85],
  seal: [0.84, 0.97],
} as const

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
/** 0..1 progress of `q` through the window [a, b]. */
export const phase = (q: number, [a, b]: readonly [number, number]) => clamp01((q - a) / (b - a))
export const smooth = (v: number) => v * v * (3 - 2 * v)
export const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2)
