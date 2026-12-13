import { films, thicknessText, warrantyText, type Film, type PpfFilm, type WindowFilm } from '../data/films'
import { ArrowIcon } from '../components/Icons'

const FINISH_LABEL: Record<PpfFilm['finish'], string> = { gloss: 'Gloss', black: 'Gloss black', matte: 'Satin matte', tint: 'Tint' }

/** Spec rows as plain text, so every value is in the pre-rendered HTML. */
function specs(f: Film): [string, string][] {
  if (f.category === 'window') return windowSpecs(f)
  const l = f.layers
  return [
    ['Finish', FINISH_LABEL[f.finish]],
    ['Total thickness', `${thicknessText(f)}, excluding liner`],
    ['Layers', `Topcoat ${l.topcoat} µm · TPU ${l.tpu} µm (±${l.tpuTolerance}) · Adhesive ${l.adhesive} µm · Liner ${l.liner} µm`],
    ['Visible light transmission', `${f.vlt}%`],
    ['Material', f.material],
    ['Warranty', warrantyText(f)],
    ['Warranty covers', f.warrantyCoverage.join(', ')],
  ]
}

function windowSpecs(f: WindowFilm): [string, string][] {
  return [
    ['Visible light transmission', `${f.vlt}%`],
    ['Infrared rejection', `${f.irRejection}%`],
    ['Total solar energy rejected', `${f.tser}%`],
    ['UV blocked', `${f.uvBlock}%`],
    ['Structure', f.structure],
    ['Layers', f.layers.join(' · ')],
    ['Warranty', warrantyText(f)],
  ]
}

function ProductRow({ film }: { film: Film }) {
  return (
    <article
      id={`product-${film.id}`}
      aria-labelledby={`product-${film.id}-title`}
      className="product-row"
      data-finish={film.finish}
      data-product={film.id}
    >
      <div className="container-x">
        <div className="product-card">
          {film.image && <img src={film.image} alt={`${film.name} installed on a car`} className="mb-6 aspect-[16/10] w-full object-cover" loading="lazy" />}
          <p className="eyebrow">{film.category === 'window' ? 'Window film' : film.tier ? `Paint protection film · Tier ${film.tier}` : 'Paint protection film'}</p>
          <h3 id={`product-${film.id}-title`} className="mt-2 font-display text-[clamp(2rem,4.5vw,3.25rem)] uppercase leading-none text-mustard">
            {film.name}
          </h3>
          <p className="mt-4 text-lg text-bone">{film.tagline}</p>
          <ul className="mt-5 space-y-2 text-[0.9375rem] text-bone/85">
            {film.points.map((p) => (
              <li key={p} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-mustard" />
                {p}
              </li>
            ))}
          </ul>
          <dl className="mt-6 grid gap-x-6 gap-y-2 border-t border-bone/12 pt-5 text-sm sm:grid-cols-[auto_1fr]">
            {specs(film).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-steel">{k}</dt>
                <dd className="text-bone/90">{v}</dd>
              </div>
            ))}
          </dl>
          <a href={film.moreHref} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.06em] hover:text-mustard">
            View more <ArrowIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  )
}

export function Products() {
  return (
    <section id="products" aria-labelledby="products-heading" data-scene="products" data-veil="0.15">
      <div className="pb-10 pt-24 md:pt-32">
        <div className="container-x" data-reveal>
          <p className="eyebrow">Our films</p>
          <h2 id="products-heading" className="heading mt-3">
            Products
          </h2>
        </div>
      </div>
      {films.map((f) => (
        <ProductRow key={f.id} film={f} />
      ))}
      <Compare />
    </section>
  )
}

/** Plain comparison table (replaced by the compare view in a later step). */
function Compare() {
  return (
    <div id="compare" className="section bg-night/80">
      <div className="container-x">
        <h3 className="font-display text-2xl uppercase md:text-3xl">Compare films</h3>
        <div className="mt-8 overflow-x-auto border border-bone/10">
          <table className="w-full min-w-[36rem] text-left text-[0.9375rem]">
            <caption className="sr-only">Armure film comparison: finish, thickness and warranty</caption>
            <thead className="bg-navy text-xs uppercase tracking-[0.12em] text-steel">
              <tr>
                {['Film', 'Finish', 'Thickness', 'Warranty'].map((h) => (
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
                  <td className="px-6 py-4">{f.category === 'window' ? 'Window tint' : FINISH_LABEL[f.finish]}</td>
                  <td className="px-6 py-4">{f.category === 'window' ? f.structure : thicknessText(f)}</td>
                  <td className="px-6 py-4">{warrantyText(f)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

