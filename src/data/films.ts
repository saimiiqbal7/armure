/**
 * The Armure film range: six paint protection films (PPF) and one window film.
 *
 * Units: thickness in microns (µm) and mil; VLT, IR rejection, TSER and UV block in percent.
 * Total thickness excludes the release liner.
 * `confirm`: values or copy the client still has to verify (also listed in the README).
 * `image`: optional install photo in /public/products/ (e.g. '/products/ultra.webp'), shown in the product row.
 */

/** How the 3D car's body (and glass) looks while a product row is in view. */
export type Finish = 'gloss' | 'black' | 'matte' | 'tint'

type FilmBase = {
  id: string
  name: string
  tagline: string
  points: string[]
  finish: Finish
  /** visible light transmission, % */
  vlt: number
  image?: string
  /** "View more" target. Point at a product page or PDF when available. */
  moreHref: string
  /** things the client must verify before launch */
  confirm?: string[]
}

/** PPF layers, top to bottom, in microns. */
export type PpfLayers = {
  topcoat: number
  tpu: number
  /** ± microns on the TPU base */
  tpuTolerance: number
  adhesive: number
  liner: number
}

export type PpfFilm = FilmBase & {
  category: 'ppf'
  /** position in the clear-gloss range (1 = entry); undefined for the specialist films */
  tier?: number
  material: 'TPU'
  totalMil: number
  /** excludes the liner */
  totalMicrons: number
  /** null when the warranty is not a number of years (see warrantyLabel) */
  warrantyYears: number | null
  warrantyLabel?: string
  warrantyCoverage: string[]
  layers: PpfLayers
}

export type WindowFilm = FilmBase & {
  category: 'window'
  /** infrared rejection, % */
  irRejection: number
  /** total solar energy rejected, % */
  tser: number
  /** UV blocked, % */
  uvBlock: number
  structure: string
  /** layer names, top to bottom (no published thicknesses) */
  layers: string[]
}

export type Film = PpfFilm | WindowFilm

const PPF_SHARED = {
  category: 'ppf',
  material: 'TPU',
  warrantyCoverage: ['Yellowing', 'Staining', 'Cracking', 'Blistering', 'Delaminating'],
  moreHref: '#compare',
} as const satisfies Partial<PpfFilm>

const CORE_POINTS = [
  'Guards against stone chips, scratches and road grime.',
  'Light swirls and scratches disappear with heat from the sun or engine.',
]

export const films: Film[] = [
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'ultra',
    name: 'Ultra',
    tier: 1,
    finish: 'gloss',
    totalMil: 7.5,
    totalMicrons: 190,
    vlt: 92,
    warrantyYears: 5,
    layers: { topcoat: 20, tpu: 150, tpuTolerance: 8, adhesive: 20, liner: 75 },
    tagline: 'Everyday protection that heals itself.',
    points: [...CORE_POINTS, 'Glossy finish.', 'Anti-yellowing.'],
  },
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'ultra-plus',
    name: 'Ultra Plus',
    tier: 2,
    finish: 'gloss',
    totalMil: 8.5,
    totalMicrons: 215,
    vlt: 92,
    warrantyYears: 5,
    layers: { topcoat: 15, tpu: 180, tpuTolerance: 8, adhesive: 20, liner: 75 },
    tagline: 'Our thickest film, for the roughest roads.',
    points: [...CORE_POINTS, 'Glossy finish.', 'Anti-yellowing.', 'Thickest TPU layer in the range at 180 µm.'],
  },
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'ultimate',
    name: 'Ultimate',
    tier: 3,
    finish: 'gloss',
    totalMil: 7.5,
    totalMicrons: 190,
    vlt: 92,
    warrantyYears: 7,
    layers: { topcoat: 15, tpu: 150, tpuTolerance: 8, adhesive: 23, liner: 85 },
    tagline: 'Optically clear, built to last seven years.',
    points: [...CORE_POINTS, 'Optically clear with a glossy finish.', 'Anti-yellowing.'],
    confirm: ['What makes Ultimate a higher tier than Ultra Plus? Add one line to the tagline or points once the client explains.'],
  },
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'platinum',
    name: 'Platinum',
    tier: 4,
    finish: 'gloss',
    totalMil: 8,
    totalMicrons: 203,
    vlt: 92,
    warrantyYears: null,
    warrantyLabel: 'Lifetime',
    layers: { topcoat: 12.5, tpu: 150, tpuTolerance: 8, adhesive: 37.5, liner: 75 },
    tagline: 'Our clearest film, backed for life.',
    points: [
      'The clearest film in the Armure range.',
      'Strongest defence against swirls, scratches and yellowing.',
      'Keeps your paint glossy for as long as you own the car.',
      'Lifetime warranty.',
    ],
    confirm: ['Lifetime warranty terms and link.'],
  },
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'gloss-black',
    name: 'Gloss Black',
    finish: 'black',
    totalMil: 8,
    totalMicrons: 203,
    vlt: 0,
    warrantyYears: 7,
    layers: { topcoat: 12.5, tpu: 150, tpuTolerance: 8, adhesive: 37.5, liner: 75 },
    tagline: 'Deep gloss black, with protection built in.',
    points: [
      'Brightening topcoat that gives a deep, glossy black finish.',
      'Nano-ceramic layer resists scratches, UV and weather.',
      'Dispersion topcoat resists stains.',
      'High-performance adhesive and flexible TPU that follows every curve.',
    ],
    confirm: ['Warranty coverage list was cut off in the spec sheet; confirm it matches the other films.'],
  },
  {
    ...PPF_SHARED,
    warrantyCoverage: [...PPF_SHARED.warrantyCoverage],
    id: 'matte',
    name: 'Matte',
    finish: 'matte',
    totalMil: 7.5,
    totalMicrons: 190,
    vlt: 72,
    warrantyYears: 7,
    layers: { topcoat: 15, tpu: 150, tpuTolerance: 8, adhesive: 23, liner: 85 },
    tagline: 'Turns any paint satin, and protects it.',
    points: [
      'Flexible, durable TPU.',
      'Self-heals minor scratches with heat.',
      "Won't yellow over time.",
      'Highly resistant to swirls and scratches.',
      'Stretches to cover every curve without seams.',
    ],
  },
  {
    id: 'window-film',
    name: 'Window Film',
    category: 'window',
    finish: 'tint',
    vlt: 71,
    irRejection: 97,
    tser: 60,
    uvBlock: 99,
    structure: '2 ply, 2 mil',
    layers: ['Scratch-resistant coating', 'Clear PET', 'Adhesive', 'Ceramic-coated PET', 'Pressure-sensitive adhesive', 'Release liner'],
    tagline: 'Ceramic tint that keeps the heat out.',
    points: [
      'Rejects up to 97% of infrared heat.',
      'Blocks 99% of UV rays.',
      "Ceramic and metal-free, so it won't interfere with phones or GPS.",
      'Reduces glare and interior fading.',
      'Holds shattered glass together in an accident.',
      'Guaranteed against fading or colour change.',
    ],
    moreHref: '#compare',
    confirm: ['Warranty term for Window Film: the spec sheet only says it is guaranteed against fading or colour change.'],
  },
]

export const ppfFilms = films.filter((f): f is PpfFilm => f.category === 'ppf')
export const filmById = (id: string) => films.find((f) => f.id === id)

/** "5 years", "Lifetime"; window film has no warranty term on its spec sheet. */
export const warrantyText = (f: Film) =>
  f.category === 'window' ? 'Fade and colour-change guarantee' : f.warrantyYears !== null ? `${f.warrantyYears} years` : (f.warrantyLabel ?? '')

/** "7.5 mil (190 µm)" */
export const thicknessText = (f: PpfFilm) => `${f.totalMil} mil (${f.totalMicrons} µm)`

export const LAYER_NAMES = { topcoat: 'Topcoat', tpu: 'TPU base', adhesive: 'Adhesive', liner: 'Liner' } as const
export type PpfLayerKey = keyof typeof LAYER_NAMES
export const LAYER_KEYS: PpfLayerKey[] = ['topcoat', 'tpu', 'adhesive', 'liner']
