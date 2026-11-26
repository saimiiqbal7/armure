/**
 * Film range. `null` renders as "TBC": fill these in when spec sheets arrive.
 * `image`: add a real install photo in /public/products/ (e.g. '/products/ultra.webp').
 */
export type Film = {
  id: string
  name: string
  description: string
  finish: string | null
  thickness: string | null
  warranty: string | null
  image?: string
  /** "View more" target. Point at a product page or PDF when available. */
  moreHref: string
}

export const films: Film[] = [
  {
    id: 'ultra',
    name: 'Ultra',
    description: 'Reliable everyday protection with a glossy finish. Guards against swirls, scratches and yellowing. Backed by a 5-year warranty.',
    finish: 'Gloss',
    thickness: null, // TBC: Ultra thickness
    warranty: '5 years',
    moreHref: '#compare',
  },
  {
    id: 'ultra-plus',
    name: 'Ultra Plus',
    description: 'A thicker 8.5-mil film for extra impact resistance, with a high-gloss finish. Backed by a 5-year warranty.',
    finish: 'High gloss',
    thickness: '8.5 mil',
    warranty: '5 years',
    moreHref: '#compare',
  },
  {
    id: 'ultimate',
    name: 'Ultimate',
    description: 'Enhanced durability for owners who keep their cars for years. Glossy finish, backed by a 7-year warranty.',
    finish: 'Gloss',
    thickness: null, // TBC: Ultimate thickness
    warranty: '7 years',
    moreHref: '#compare',
  },
  {
    id: 'platinum',
    name: 'Platinum',
    description: 'Our top-of-the-line film, backed by a lifetime warranty.',
    finish: null, // TBC: Platinum finish
    thickness: null, // TBC: Platinum thickness
    warranty: 'Lifetime',
    moreHref: '#compare',
  },
  {
    id: 'gloss-black',
    name: 'Gloss Black',
    description: 'A styling film for two-tone looks. The gloss finish works with every paint colour.',
    finish: 'Gloss black',
    thickness: null, // TBC: Gloss Black thickness
    warranty: null, // TBC: Gloss Black warranty
    moreHref: '#compare',
  },
  {
    id: 'matte',
    name: 'Matte',
    description: 'A matte finish that still protects against scratches and stone chips.',
    finish: 'Matte',
    thickness: null, // TBC: Matte thickness
    warranty: null, // TBC: Matte warranty
    moreHref: '#compare',
  },
  {
    id: 'window-film',
    name: 'Window Film',
    description: 'Blocks 100% of UV, up to 400nm, to protect skin and eyes. Colour-stable, so it will not fade.',
    finish: null, // TBC: Window Film finish / shade options
    thickness: null, // TBC: Window Film thickness
    warranty: null, // TBC: Window Film warranty
    moreHref: '#compare',
  },
]
