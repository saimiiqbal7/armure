import { useEffect, useRef, useState } from 'react'
import { films, thicknessText, warrantyText, LAYER_NAMES, type Film, type PpfFilm, type PpfLayerKey, type WindowFilm } from '../data/films'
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

/** Pixels per micron in the static diagram: one scale for every film, so they compare. */
const DIAGRAM_PX_PER_UM = 0.42
const DIAGRAM_ORDER: PpfLayerKey[] = ['topcoat', 'tpu', 'adhesive', 'liner']
const DIAGRAM_FILL: Record<PpfLayerKey, string> = {
  topcoat: 'rgb(190 216 255 / .55)',
  tpu: 'rgb(170 200 245 / .32)',
  adhesive: 'rgb(238 242 247 / .5)',
  liner: '#e9e3d4',
}

/**
 * Static layer diagram, for reduced motion, low-end devices and no WebGL (the 3D X-ray replaces it when live:
 * html[data-stage='live'] hides it). Thicknesses to scale with each other across films.
 */
function LayerDiagram({ film }: { film: PpfFilm }) {
  const gap = 6
  const pad = 10
  let y = pad
  let labelY = -Infinity
  const rows = DIAGRAM_ORDER.map((k) => {
    const h = Math.max(3, film.layers[k] * DIAGRAM_PX_PER_UM)
    // labels sit beside their layer, but never closer than 18px to the one above
    labelY = Math.max(y + h / 2, labelY + 18)
    const r = { k, y, h, ly: labelY }
    y += h + gap
    return r
  })
  const H = Math.max(y - gap, labelY + 8) + pad
  return (
    <figure className="layer-diagram mt-6">
      <svg viewBox={`0 0 340 ${H}`} width="100%" role="img" aria-label={`${film.name} layers: ${DIAGRAM_ORDER.map((k) => `${LAYER_NAMES[k]} ${film.layers[k]} µm`).join(', ')}`}>
        {rows.map(({ k, y, h, ly }) => (
          <g key={k}>
            <rect x="0" y={y} width="170" height={h} fill={DIAGRAM_FILL[k]} stroke="rgb(207 226 255 / .7)" strokeWidth="1" />
            <text x="184" y={ly} dominantBaseline="middle" fontSize="12" fill="#ece7dc" letterSpacing="1">
              {LAYER_NAMES[k].toUpperCase()}
              <tspan fill="#f2c14e" dx="8">
                {film.layers[k]} µm
              </tspan>
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-xs text-steel">Layers magnified, to scale with each other. The liner is removed at install.</figcaption>
    </figure>
  )
}

/**
 * Window Film's four headline numbers. The final values are in the HTML; once the row scrolls into view they
 * count up from zero (instantly with reduced motion).
 */
function StatChips({ film }: { film: WindowFilm }) {
  const chips: [number, string][] = [
    [film.irRejection, 'IR rejected'],
    [film.uvBlock, 'UV blocked'],
    [film.tser, 'Total solar energy rejected'],
    [film.vlt, 'Visible light through'],
  ]
  const ref = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const list = ref.current
    if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const nums = [...list.querySelectorAll<HTMLElement>('[data-to]')]
    const show = (k: number) => nums.forEach((n) => (n.textContent = `${Math.round(Number(n.dataset.to) * k)}%`))
    const r = list.getBoundingClientRect()
    if (r.top > window.innerHeight || r.bottom < 0) show(0) // not on screen yet: count up when it arrives
    else return
    let raf = 0
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const t0 = performance.now()
        const tick = () => {
          const k = Math.min(1, (performance.now() - t0) / 1400)
          show(1 - Math.pow(1 - k, 3))
          if (k < 1) raf = requestAnimationFrame(tick)
        }
        tick()
      },
      { threshold: 0.6 },
    )
    io.observe(list)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <ul ref={ref} className="mt-6 grid grid-cols-2 gap-2" aria-label="Window Film performance">
      {chips.map(([v, label]) => (
        <li key={label} className="stat-chip">
          <span className="stat-chip__value" data-to={v}>
            {v}%
          </span>
          <span className="stat-chip__label">{label}</span>
        </li>
      ))}
    </ul>
  )
}

/** Static window film picture (fallback for the 3D rays): most rays bounce off the glass, one gets through. */
function RayDiagram() {
  const hits = [30, 54, 78, 102, 126]
  return (
    <figure className="layer-diagram mt-6">
      <svg viewBox="0 0 340 160" width="100%" role="img" aria-label="Infrared rays striking tinted glass: almost all reflect away, a small fraction passes through">
        <rect x="200" y="10" width="10" height="140" fill="rgb(20 28 50 / .9)" stroke="rgb(207 226 255 / .6)" />
        {hits.map((y, i) => (
          <g key={y} stroke="#ffb15c" strokeWidth="2" fill="none" opacity={0.85}>
            <path d={`M ${80} ${y - 26} L 200 ${y}`} />
            {i === 2 ? <path d={`M 210 ${y} L 300 ${y + 20}`} opacity={0.3} strokeDasharray="4 4" /> : <path d={`M 200 ${y} L 90 ${y + 26}`} opacity={0.55} />}
          </g>
        ))}
        <text x="300" y="150" textAnchor="end" fontSize="11" fill="#9aa4bd">
          inside
        </text>
        <text x="10" y="150" fontSize="11" fill="#9aa4bd">
          sun
        </text>
      </svg>
      <figcaption className="mt-2 text-xs text-steel">Ceramic layer reflects most infrared heat before it reaches the cabin.</figcaption>
    </figure>
  )
}

function ProductRow({ film }: { film: Film }) {
  // portrait screens collapse the spec list so the 3D stays visible above the card (desktop always shows it)
  const [specsOpen, setSpecsOpen] = useState(false)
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
          {film.category === 'window' && <StatChips film={film} />}
          {film.category === 'ppf' ? <LayerDiagram film={film} /> : <RayDiagram />}
          <div className="product-specs" data-open={specsOpen}>
            <button
              type="button"
              className="product-specs__toggle"
              aria-expanded={specsOpen}
              aria-controls={`specs-${film.id}`}
              onClick={() => setSpecsOpen((o) => !o)}
            >
              {specsOpen ? 'Hide specs' : 'Show specs'}
            </button>
            <dl id={`specs-${film.id}`} className="mt-6 grid gap-x-6 gap-y-2 border-t border-bone/12 pt-5 text-sm sm:grid-cols-[auto_1fr]">
              {specs(film).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-steel">{k}</dt>
                  <dd className="text-bone/90">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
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

