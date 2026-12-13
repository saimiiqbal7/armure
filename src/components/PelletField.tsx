/**
 * Drawn TPU pellets: clear, glassy lentils scattered thicker towards the right, fading out on the left so
 * there is no hard box edge. Seeded, so the server-rendered and client markup match.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const W = 600
const H = 460

type Pellet = { x: number; y: number; rx: number; ry: number; rot: number; depth: number }

const PELLETS: Pellet[] = (() => {
  const rnd = mulberry32(42)
  const out: Pellet[] = []
  for (let i = 0; i < 230; i++) {
    // denser to the right: x skewed with a power curve, a looser spray on the left
    const depth = rnd() // 0 = far (small, dim), 1 = near
    const rx = 6 + depth * 12 + rnd() * 3
    // kept inside the frame (no clipped pellets at the edges)
    const x = rx + (W - 2 * rx) * (1 - Math.pow(rnd(), 1.9))
    const y = rx + (H - 2 * rx) * rnd()
    out.push({ x, y, rx, ry: rx * (0.62 + rnd() * 0.12), rot: rnd() * 180, depth })
  }
  return out.sort((a, b) => a.depth - b.depth)
})()

/** Two decimals keep the markup small and identical between server and client. */
const n = (v: number) => Math.round(v * 100) / 100

export function PelletField({ className = '', label }: { className?: string; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label}>
      <defs>
        <radialGradient id="pellet-body" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#dde8fa" stopOpacity="0.06" />
          <stop offset="62%" stopColor="#dde8fa" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#eef4ff" stopOpacity="0.62" />
        </radialGradient>
        <linearGradient id="pellet-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="38%" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="70%" stopColor="#fff" stopOpacity="1" />
          <stop offset="92%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0.55" />
        </linearGradient>
        <mask id="pellet-mask">
          <rect width={W} height={H} fill="url(#pellet-fade)" />
        </mask>
      </defs>
      <g mask="url(#pellet-mask)">
        {PELLETS.map((p, i) => (
          <g key={i} transform={`translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.rot)})`} opacity={n(0.45 + p.depth * 0.55)}>
            <ellipse rx={n(p.rx)} ry={n(p.ry)} fill="url(#pellet-body)" stroke="#e6eefc" strokeOpacity={n(0.35 + p.depth * 0.35)} strokeWidth="0.8" />
            {/* specular highlight */}
            <ellipse cx={n(-p.rx * 0.32)} cy={n(-p.ry * 0.38)} rx={n(p.rx * 0.32)} ry={n(p.ry * 0.2)} fill="#fff" opacity={n(0.55 + p.depth * 0.4)} />
          </g>
        ))}
      </g>
    </svg>
  )
}
