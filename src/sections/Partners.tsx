import { ImageSlot } from '../components/ImageSlot'
import { PelletField } from '../components/PelletField'

/** Optional photo of the TPU pellets (e.g. '/partners/tpu-pellets.webp'). Until then a drawn pellet field shows. */
const PELLETS_PHOTO: string | undefined = undefined

/**
 * Raw-material partners. Text placeholders for now. To use logos, drop monochrome SVGs in
 * /public/partners/ and set `logo: '/partners/basf.svg'` on each entry.
 */
const partners: { name: string; logo?: string }[] = [
  { name: 'Huntsman' },
  { name: 'Ashland' },
  { name: 'BASF' },
  { name: 'Argotec' },
  { name: 'Mitsui Chemicals' },
  { name: 'Lubrizol' },
]

export function Partners() {
  return (
    <section id="partners" aria-labelledby="partners-heading" className="section" data-scene="partners" data-veil="0.75">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <p className="eyebrow">Our premium raw material</p>
          <h2 id="partners-heading" className="heading mt-3 text-mustard">
            Partners
          </h2>
          <p className="lead mt-5 !text-bone/80">Our films are made with raw materials from leading chemical manufacturers.</p>
          <ul className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-bone/8 bg-bone/8 sm:grid-cols-3">
            {partners.map((p) => (
              <li key={p.name} className="flex h-20 items-center justify-center bg-night/95 px-3 text-center md:h-24">
                {p.logo ? (
                  <img src={p.logo} alt={p.name} className="h-8 w-auto opacity-75 grayscale" loading="lazy" />
                ) : (
                  <span className="font-display text-[0.9375rem] uppercase text-bone/90">{p.name}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
        {PELLETS_PHOTO ? (
          <ImageSlot src={PELLETS_PHOTO} alt="Thermoplastic polyurethane (TPU) pellets" label="TPU pellets" className="aspect-[4/3] w-full" />
        ) : (
          <PelletField className="h-auto w-full" label="Clear thermoplastic polyurethane (TPU) pellets, the raw material of Armure film" />
        )}
      </div>
    </section>
  )
}
