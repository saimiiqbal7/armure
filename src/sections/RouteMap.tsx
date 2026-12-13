import { useEffect, useMemo, useRef } from 'react'
import { cities, installers, type CityId } from '../data/installers'
import { prefersReducedMotion } from '../lib/device'
import { page } from '../hero/store'
import { frames } from '../hero/frames'

/** A place on the map: a city, or Islamabad + Rawalpindi together. */
export type Place = CityId | 'twin'
export type Selection = 'all' | Place

export const PLACE_NAME: Record<Place, string> = {
  twin: 'Twin Cities',
  islamabad: 'Islamabad',
  rawalpindi: 'Rawalpindi',
  lahore: 'Lahore',
  karachi: 'Karachi',
  faisalabad: 'Faisalabad',
  multan: 'Multan',
  peshawar: 'Peshawar',
  sargodha: 'Sargodha',
}

/** Road network (an abstract constellation, not a country outline). */
const ROADS: [CityId, CityId][] = [
  ['peshawar', 'islamabad'],
  ['islamabad', 'rawalpindi'],
  ['rawalpindi', 'sargodha'],
  ['rawalpindi', 'lahore'],
  ['sargodha', 'faisalabad'],
  ['lahore', 'faisalabad'],
  ['faisalabad', 'multan'],
  ['lahore', 'multan'],
  ['multan', 'karachi'],
]

/**
 * viewBox and projection of the city centres: equirectangular, but distances from the north-east corner are
 * eased with a power curve (CURVE < 1). Karachi is far from the other seven, which plain projection crowds
 * into one corner; this spreads the northern cluster and pulls Karachi in, keeping every city in order.
 */
const W = 520
const H = 560
const PAD = 60
const CURVE = 0.62
const maxLng = Math.max(...cities.map((c) => c.lng))
const maxLat = Math.max(...cities.map((c) => c.lat))
const ease = (d: number) => Math.pow(d, CURVE)
const spanX = Math.max(...cities.map((c) => ease(maxLng - c.lng)))
const spanY = Math.max(...cities.map((c) => ease(maxLat - c.lat)))
const project = (lat: number, lng: number) => ({
  x: W - PAD - (ease(maxLng - lng) / spanX) * (W - 2 * PAD),
  y: PAD + (ease(maxLat - lat) / spanY) * (H - 2 * PAD),
})
const BASE = Object.fromEntries(cities.map((c) => [c.id, project(c.lat, c.lng)])) as Record<CityId, { x: number; y: number }>
const TWIN = { x: (BASE.islamabad.x + BASE.rawalpindi.x) / 2, y: (BASE.islamabad.y + BASE.rawalpindi.y) / 2 }
/** When the Twin Cities node splits, the two sit this far apart (they are only ~14 km apart in reality). */
const SPLIT = { islamabad: { x: 20, y: -16 }, rawalpindi: { x: -16, y: 20 } }
/** Which side of the node each label sits on. */
const LABEL_SIDE: Record<Place, 'left' | 'right' | 'below'> = {
  twin: 'right',
  islamabad: 'right',
  rawalpindi: 'left',
  peshawar: 'left',
  sargodha: 'left',
  faisalabad: 'left',
  lahore: 'below',
  multan: 'left',
  karachi: 'right',
}

const COUNT = Object.fromEntries(cities.map((c) => [c.id, installers.filter((i) => i.city === c.id).length])) as Record<CityId, number>
export const placeCount = (p: Place) => (p === 'twin' ? COUNT.islamabad + COUNT.rawalpindi : COUNT[p])
const radius = (n: number) => 7 + 2.6 * Math.sqrt(n)

export const isTwinPart = (p: Selection) => p === 'twin' || p === 'islamabad' || p === 'rawalpindi'

function positions(split: boolean) {
  const pos = { ...BASE }
  if (split) {
    pos.islamabad = { x: TWIN.x + SPLIT.islamabad.x, y: TWIN.y + SPLIT.islamabad.y }
    pos.rawalpindi = { x: TWIN.x + SPLIT.rawalpindi.x, y: TWIN.y + SPLIT.rawalpindi.y }
  } else {
    pos.islamabad = pos.rawalpindi = TWIN
  }
  return pos
}

/** Shortest road route between two cities (Dijkstra on the layout distances). */
function route(from: CityId, to: CityId, pos: Record<CityId, { x: number; y: number }>): CityId[] {
  const dist: Partial<Record<CityId, number>> = { [from]: 0 }
  const prev: Partial<Record<CityId, CityId>> = {}
  const todo = new Set<CityId>(cities.map((c) => c.id))
  while (todo.size) {
    let u: CityId | null = null
    for (const c of todo) if (dist[c] !== undefined && (u === null || dist[c]! < dist[u]!)) u = c
    if (u === null) break
    todo.delete(u)
    if (u === to) break
    for (const [a, b] of ROADS) {
      const v = a === u ? b : b === u ? a : null
      if (!v || !todo.has(v)) continue
      const d = dist[u]! + Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y)
      if (dist[v] === undefined || d < dist[v]!) {
        dist[v] = d
        prev[v] = u
      }
    }
  }
  const path: CityId[] = [to]
  while (path[0] !== from && prev[path[0]]) path.unshift(prev[path[0]]!)
  return path
}

const placeNode = (p: Place): CityId => (p === 'twin' ? 'rawalpindi' : p)

type Props = {
  selection: Selection
  onSelect: (s: Selection) => void
}

/**
 * Installers route map: an SVG constellation of the eight cities joined by the main roads, gold on navy.
 * Node size reflects the installer count; Islamabad and Rawalpindi are one "Twin Cities" node that splits
 * when selected. Selecting a city sends a gold dot along the roads from the previous one, and boosts the
 * 3D car's drive in sync. Nodes are real buttons (keyboard and screen readers); the line work is decorative.
 */
export function RouteMap({ selection, onSelect }: Props) {
  const split = isTwinPart(selection)
  const pos = useMemo(() => positions(split), [split])
  const dot = useRef<SVGCircleElement>(null)
  const trail = useRef<SVGPolylineElement>(null)
  // where the gold dot is: the last place selected, starting at the Twin Cities
  const lastPlace = useRef<Place>('twin')

  // move the gold dot along the roads to the newly selected place
  useEffect(() => {
    const target = selection === 'all' ? null : selection
    const d = dot.current
    if (!target || !d) return
    const start = lastPlace.current
    lastPlace.current = target
    const end = target === 'twin' ? TWIN : pos[target]
    const startPt = start === 'twin' ? TWIN : pos[start]
    const via = route(placeNode(start), placeNode(target), pos).slice(1, -1).map((c) => pos[c])
    const pts = [startPt, ...via, end]
    const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
    const total = seg.reduce((a, b) => a + b, 0)
    const place = (x: number, y: number) => {
      d.setAttribute('cx', x.toFixed(1))
      d.setAttribute('cy', y.toFixed(1))
    }
    if (total < 1 || prefersReducedMotion()) {
      place(end.x, end.y)
      trail.current?.setAttribute('points', '')
      return
    }
    trail.current?.setAttribute('points', pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))
    const ms = Math.min(2200, Math.max(600, total * 4))
    const t0 = performance.now()
    let raf = 0
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / ms)
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      let s = e * total
      let i = 0
      while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]
      const f = seg[i] ? s / seg[i] : 1
      place(pts[i].x + (pts[i + 1].x - pts[i].x) * f, pts[i].y + (pts[i + 1].y - pts[i].y) * f)
      // the 3D car drives harder while the dot travels (PageFx reads page.driveBoost)
      page.driveBoost = Math.sin(Math.PI * k)
      frames.kick()
      if (k < 1) raf = requestAnimationFrame(tick)
      else {
        page.driveBoost = 0
        trail.current?.setAttribute('points', '')
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      page.driveBoost = 0
    }
  }, [selection, pos])

  const nodes: Place[] = split
    ? ['islamabad', 'rawalpindi', 'peshawar', 'lahore', 'faisalabad', 'sargodha', 'multan', 'karachi']
    : ['twin', 'peshawar', 'lahore', 'faisalabad', 'sargodha', 'multan', 'karachi']
  const at = (p: Place) => (p === 'twin' ? TWIN : pos[p])

  return (
    <div className="route-map">
      <svg viewBox={`0 0 ${W} ${H}`} className="route-map__svg" aria-hidden="true">
        <defs>
          <filter id="rm-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {ROADS.map(([a, b]) => {
          const p = pos[a]
          const q = pos[b]
          if (p === q) return null
          return (
            <g key={`${a}-${b}`}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="route-map__road" />
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="route-map__pulse" pathLength={100} />
            </g>
          )
        })}
        <polyline ref={trail} className="route-map__trail" points="" />
        {nodes.map((p) => {
          const { x, y } = at(p)
          const on = selection === p || (selection === 'twin' && (p === 'islamabad' || p === 'rawalpindi'))
          return <circle key={p} cx={x} cy={y} r={radius(placeCount(p))} className="route-map__node" data-on={on} filter="url(#rm-glow)" />
        })}
        <circle ref={dot} cx={TWIN.x} cy={TWIN.y} r="6" className="route-map__dot" filter="url(#rm-glow)" />
      </svg>

      {nodes.map((p) => {
        const { x, y } = at(p)
        const n = placeCount(p)
        const on = selection === p
        return (
          <button
            key={p}
            type="button"
            className="route-map__btn"
            data-side={LABEL_SIDE[p]}
            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, ['--r' as string]: `${(radius(n) / W) * 100}cqw` }}
            aria-pressed={on}
            aria-label={`${PLACE_NAME[p]}, ${n} installer${n === 1 ? '' : 's'}`}
            onClick={() => onSelect(p)}
          >
            <span className="route-map__name" aria-hidden="true">
              {PLACE_NAME[p]}
            </span>
            <span className="route-map__tip" aria-hidden="true">
              {PLACE_NAME[p]} · {n} installer{n === 1 ? '' : 's'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
