import { films, type Film } from '../data/films'
import { ImageSlot } from '../components/ImageSlot'
import { ArrowIcon } from '../components/Icons'
import type { Finish } from '../hero/store'

const tbc = (v: string | null) => v ?? 'TBC'

/** The 3D car's finish while each product row is centred (see HeroScene). Platinum's finish is TBC, so it stays gloss. */
const FINISH: Record<string, Finish> = {
  ultra: 'gloss',
  'ultra-plus': 'high-gloss',
  ultimate: 'gloss',
  'gloss-black': 'black',
  matte: 'matte',
  'window-film': 'tint',
}
const Val = ({ v }: { v: string | null }) => (v === null ? <span className="text-steel" title="To be confirmed">TBC</span> : <>{v}</>)

function ProductRow({ film, index }: { film: Film; index: number }) {
  const flip = index % 2 === 1
  return (
    <article
      id={`product-${film.id}`}
      aria-labelledby={`product-${film.id}-title`}
      className="border-t border-bone/8"
      data-finish={FINISH[film.id] ?? 'gloss'}
    >
      <div className="grid md:grid-cols-2">
        {/* Product image: real install photo, e.g. /products/ultra.webp (set `image` in data/films.ts) */}
        <ImageSlot
          src={film.image}
          alt={`${film.name} paint protection film installed on a car`}
          label={`${film.name} image`}
          className={`aspect-[16/10] w-full md:aspect-auto md:min-h-[26rem] ${flip ? 'md:order-2' : ''}`}
        />
        <div className="flex items-center px-5 py-12 md:px-12 lg:px-20" data-reveal>
          <div className="w-full max-w-md">
            <p className="eyebrow">Armure</p>
            <h3 id={`product-${film.id}-title`} className="mt-2 font-display text-[clamp(2rem,4.5vw,3.25rem)] uppercase leading-none text-mustard">
              {film.name}
            </h3>
            <p className="mt-5 text-bone/85">{film.description}</p>
            <div className="mt-8 flex items-center justify-between gap-4 border-t border-bone/15 pt-4">
              <span className="text-sm text-steel">Warranty: {tbc(film.warranty)}</span>
              <a href={film.moreHref} className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.06em] hover:text-mustard">
                View more <ArrowIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export function Products() {
  return (
    <section id="products" aria-labelledby="products-heading" data-scene="products" data-veil="0.55">
      <div className="pb-14 pt-24 md:pt-32">
        <div className="container-x" data-reveal>
          <p className="eyebrow">Our films</p>
          <h2 id="products-heading" className="heading mt-3">
            Products
          </h2>
        </div>
      </div>
      {films.map((f, i) => (
        <ProductRow key={f.id} film={f} index={i} />
      ))}
      <Compare />
    </section>
  )
}

function Compare() {
  const cols = ['Finish', 'Thickness', 'Warranty'] as const
  const val = (f: Film, c: (typeof cols)[number]) => (c === 'Finish' ? f.finish : c === 'Thickness' ? f.thickness : f.warranty)
  return (
    <div id="compare" className="section bg-night/60">
      <div className="container-x">
        <h3 className="font-display text-2xl uppercase md:text-3xl" data-reveal>
          Compare films
        </h3>

        {/* Desktop/tablet table */}
        <div className="mt-8 hidden overflow-hidden border border-bone/10 md:block" data-reveal>
          <table className="w-full text-left text-[0.9375rem]">
            <caption className="sr-only">Armure film comparison: finish, thickness and warranty</caption>
            <thead className="bg-navy text-xs uppercase tracking-[0.12em] text-steel">
              <tr>
                {['Film', ...cols].map((h) => (
                  <th key={h} scope="col" className="px-6 py-4 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-bone/8">
              {films.map((f) => (
                <tr key={f.id}>
                  <th scope="row" className="px-6 py-4 font-display font-normal uppercase text-mustard">
                    <a href={`#product-${f.id}`} className="hover:underline">
                      {f.name}
                    </a>
                  </th>
                  {cols.map((c) => (
                    <td key={c} className="px-6 py-4">
                      <Val v={val(f, c)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile: swipeable cards */}
        <div className="md:hidden">
          <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 [scrollbar-width:none]" aria-label="Film comparison, swipe for more">
            {films.map((f) => (
              <li key={f.id} className="card w-[78%] shrink-0 snap-center p-6">
                <p className="font-display text-xl uppercase text-mustard">{f.name}</p>
                <dl className="mt-4 space-y-3 text-sm">
                  {cols.map((c) => (
                    <div key={c} className="flex justify-between gap-4 border-b border-bone/8 pb-3">
                      <dt className="text-steel">{c}</dt>
                      <dd className="text-right">
                        <Val v={val(f, c)} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="text-center text-xs text-steel">Swipe to compare →</p>
        </div>
      </div>
    </div>
  )
}
