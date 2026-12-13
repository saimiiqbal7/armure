import { useEffect, useState, type ReactNode } from 'react'
import { filmById, ppfFilms, thicknessText, warrantyText, type Film } from '../data/films'
import { prefersReducedMotion } from '../lib/device'

type Finish = 'gloss' | 'matte' | 'black' | 'tint'
type Keep = 'lt3' | '3to6' | '6plus' | 'forever'
type Roads = 'city' | 'rough'
type Answers = { finish?: Finish; keep?: Keep; roads?: Roads }

const Q1: [Finish, string][] = [
  ['gloss', 'Clear gloss'],
  ['matte', 'Satin matte'],
  ['black', 'Gloss black'],
  ['tint', 'I want window tint'],
]
const Q2: [Keep, string][] = [
  ['lt3', 'Under 3 years'],
  ['3to6', '3 to 6 years'],
  ['6plus', '6+ years'],
  ['forever', 'Forever'],
]
const Q3: [Roads, string][] = [
  ['city', 'Mostly city'],
  ['rough', 'Highways and rough roads'],
]

/**
 * Routing: Matte -> matte, Black -> gloss-black, Tint -> window-film.
 * Clear gloss: Forever -> platinum; 6+ -> ultimate; otherwise rough roads -> ultra-plus, city -> ultra.
 * The roads question is only asked when it decides the answer (under 6 years).
 */
function recommend(a: Answers): string | null {
  if (a.finish === 'matte') return 'matte'
  if (a.finish === 'black') return 'gloss-black'
  if (a.finish === 'tint') return 'window-film'
  if (a.finish !== 'gloss' || !a.keep) return null
  if (a.keep === 'forever') return 'platinum'
  if (a.keep === '6plus') return 'ultimate'
  if (!a.roads) return null
  return a.roads === 'rough' ? 'ultra-plus' : 'ultra'
}

/** Smooth-scroll to a product row (which also brings up its 3D state) and focus it. */
function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(null, '', `#${id}`)
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

function Question<T extends string>({ n, title, options, value, onPick }: { n: number; title: string; options: [T, string][]; value?: T; onPick: (v: T) => void }) {
  return (
    <fieldset className="finder-q">
      <legend className="finder-q__title">
        <span className="finder-q__n">{n}</span> {title}
      </legend>
      <div className={`finder-q__opts ${options.length === 2 ? 'finder-q__opts--two' : ''}`}>
        {options.map(([v, label]) => (
          <button key={v} type="button" className="finder-opt" aria-pressed={value === v} onClick={() => onPick(v)}>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Finder() {
  const [a, setA] = useState<Answers>({})
  const id = recommend(a)
  const film = id ? filmById(id) : undefined
  return (
    <div className="finder">
      <Question n={1} title="What finish do you want?" options={Q1} value={a.finish} onPick={(finish) => setA({ finish })} />
      {a.finish === 'gloss' && <Question n={2} title="How long will you keep the car?" options={Q2} value={a.keep} onPick={(keep) => setA({ finish: 'gloss', keep })} />}
      {a.finish === 'gloss' && (a.keep === 'lt3' || a.keep === '3to6') && (
        <Question n={3} title="Your roads?" options={Q3} value={a.roads} onPick={(roads) => setA({ ...a, roads })} />
      )}
      <div aria-live="polite">{film && <Result film={film} onReset={() => setA({})} />}</div>
    </div>
  )
}

function Result({ film, onReset }: { film: Film; onReset: () => void }) {
  return (
    <div className="finder-result">
      <p className="eyebrow">Your film</p>
      <p className="mt-2 font-display text-[clamp(1.8rem,4vw,2.6rem)] uppercase leading-none text-mustard">{film.name}</p>
      <p className="mt-3 text-bone">{film.tagline}</p>
      <p className="mt-1 text-sm text-steel">Warranty: {warrantyText(film)}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href={`#product-${film.id}`}
          className="btn btn-primary"
          onClick={(e) => {
            e.preventDefault()
            goTo(`product-${film.id}`)
          }}
        >
          See {film.name}
        </a>
        <a
          href="#installers"
          className="btn btn-ghost"
          onClick={(e) => {
            e.preventDefault()
            goTo('installers')
          }}
        >
          Find an installer
        </a>
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Start again
        </button>
      </div>
    </div>
  )
}

/** Clear-gloss range by tier, then the specialist films (Gloss Black, Matte). */
const COMPARE = [...ppfFilms].sort((x, y) => (x.tier ?? 99) - (y.tier ?? 99))
const MAX_MICRONS = Math.max(...COMPARE.map((f) => f.totalMicrons))
/** Years that fill the warranty bar; Lifetime is drawn full with its label. */
const WARRANTY_SCALE = 10

function Bars({ title, note, rows }: { title: string; note?: string; rows: { f: (typeof COMPARE)[number]; pct: number; label: ReactNode }[] }) {
  return (
    <figure className="compare-chart">
      <figcaption className="compare-chart__title">
        {title}
        {note && <span className="compare-chart__note"> {note}</span>}
      </figcaption>
      <ul>
        {rows.map(({ f, pct, label }) => (
          <li key={f.id} className="compare-row">
            <a href={`#product-${f.id}`} className="compare-row__name" onClick={(e) => (e.preventDefault(), goTo(`product-${f.id}`))}>
              {f.name}
            </a>
            <span className="compare-row__track" aria-hidden="true">
              <span className="compare-row__bar" style={{ width: `${pct}%` }} />
            </span>
            <span className="compare-row__value">{label}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

function Compare() {
  return (
    <div className="compare">
      <Bars
        title="Total thickness"
        note="(µm, excluding liner)"
        rows={COMPARE.map((f) => ({ f, pct: (f.totalMicrons / MAX_MICRONS) * 100, label: thicknessText(f) }))}
      />
      <Bars
        title="Warranty"
        rows={COMPARE.map((f) => ({
          f,
          pct: f.warrantyYears === null ? 100 : (f.warrantyYears / WARRANTY_SCALE) * 100,
          label: warrantyText(f),
        }))}
      />
    </div>
  )
}

type Tab = 'finder' | 'compare'

/**
 * Above the product rows: a film finder (three quick questions) and a compare view (thickness and warranty
 * bars for the six paint protection films). Both tabs are in the HTML; "View more" links (#compare) open
 * the compare tab.
 */
export function FilmTools() {
  const [tab, setTab] = useState<Tab>('finder')
  useEffect(() => {
    const sync = () => {
      if (location.hash === '#compare') setTab('compare')
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return (
    <div id="compare" className="container-x">
      <div className="film-tools">
        <div role="tablist" aria-label="Choose a film" className="film-tools__tabs">
          {(
            [
              ['finder', 'Find your film'],
              ['compare', 'Compare films'],
            ] as const
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`panel-${t}`}
              className="film-tools__tab"
              onClick={() => setTab(t)}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="panel-finder" aria-labelledby="tab-finder" hidden={tab !== 'finder'}>
          <Finder />
        </div>
        <div role="tabpanel" id="panel-compare" aria-labelledby="tab-compare" hidden={tab !== 'compare'}>
          <Compare />
        </div>
      </div>
    </div>
  )
}
