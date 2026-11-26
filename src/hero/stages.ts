/**
 * The hero plays one story in two acts on the same car, each opened by a title slide:
 *   Act 1, "Your car without Armure PPF": the road, chipped.
 *   Act 2, "Your car with Armure PPF": film goes on, layers, the same road, not a mark.
 * Copy is from reference/index.html; the final line quotes the act-1 chip count.
 */

/** Story timing in seconds. Storm length and install duration match the prototype's pacing. */
export const STORY = {
  storm1: [4, 11] as const, // the opening title slide holds for 4 s first
  act2: 14.5, // chips clear, counters restart
  install: [15.3, 3.6] as const, // start, duration (prototype: 3.6 s)
  layers: 19.5, // "Engineered in layers": car-sized layer sheets rise out of the car
  storm2: [26.1, 33.1] as const,
  loop: 38.5,
} as const

/** Phases of the layers chapter, in seconds from STORY.layers. */
export const LAYER_TIMING = {
  rise: [0.4, 1.1] as const, // each shell's lift (start, duration)
  stagger: 0.12, // delay between shells, top coat first
  labels: [2.0, 0.4] as const,
  collapse: [4.7, 0.9] as const,
  end: 6.3, // all shells back on the body
} as const

/** True while the car-shaped layer shells replace the real paint (t relative to STORY.layers). */
export const layersActive = (t: number) => t > LAYER_TIMING.rise[0] - 0.02 && t < LAYER_TIMING.end

export type Chapter = {
  start: number
  act: 1 | 2
  step: string
  head: string
  /** `{n}` is replaced with the act-1 chip count. */
  sub: string
  /** index of a headline word to colour (red in act 1, mustard in act 2) */
  accent?: number
}

export const CHAPTERS: Chapter[] = [
  { start: 0, act: 1, step: '01 / Part one', head: 'Your car without Armure PPF', accent: 2, sub: 'Fresh factory paint, straight off the line.' },
  { start: STORY.storm1[0], act: 1, step: '02 / The road', head: 'Gravel. Grit. Dust.', sub: 'Every motorway kilometre throws this at your car.' },
  { start: STORY.storm1[1] + 0.6, act: 1, step: '03 / No film', head: 'Chipped.', sub: 'Each white fleck is bare primer showing through.' },
  { start: STORY.act2, act: 2, step: '04 / Part two', head: 'Your car with Armure PPF', accent: 2, sub: 'Same car, fresh paint. Optically clear film, wrapped panel by panel.' },
  { start: STORY.layers, act: 2, step: '05 / The film', head: 'Engineered in layers.', sub: 'A self-healing top coat, a tough TPU core and adhesive, over your factory paint.' },
  { start: STORY.storm2[0], act: 2, step: '06 / The road', head: 'Same storm.', sub: 'Same gravel, same speed.' },
  { start: STORY.storm2[1] + 0.6, act: 2, step: '07 / Result', head: 'Not a mark.', sub: 'The film took every hit. Without it, {n} chips.' },
]

/** End time of chapter i (start of the next one, or the loop end). */
export const chapterEnd = (i: number) => (i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].start : STORY.loop)

export const RESULT_CHAPTER = CHAPTERS.length - 1
/** Chip count quoted in the result when no act 1 has played (reduced motion, poster, no WebGL). */
export const DEFAULT_CHIPS = 40

export const subFor = (c: Chapter, chips: number) => c.sub.replace('{n}', String(chips || DEFAULT_CHIPS))
