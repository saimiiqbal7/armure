import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYERS } from './layers'
import { LAYER_TIMING as LT, STORY, layersActive } from './stages'
import { layerOverlay, storyClock } from './store'

/** Sheet footprint: roughly the car's plan (length along x, width along z), world units. */
const SHEET_W = 4.4
const SHEET_D = 1.9
/** Gentle dome so each sheet reads as a body panel. */
const DROP_X = 0.16
const DROP_Z = 0.1
const KX = DROP_X / (SHEET_W / 2) ** 2
const KZ = DROP_Z / (SHEET_D / 2) ** 2
/** Vertical spacing between sheets in the stack, and clearance above the roof. */
const GAP = 0.34
const CLEARANCE = 0.3

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2)

function surface(x: number, z: number, d: number, out: THREE.Vector3) {
  const n = new THREE.Vector3(2 * KX * x, 1, 2 * KZ * z).normalize()
  return out.set(x, -(KX * x * x + KZ * z * z), z).addScaledVector(n, d)
}

/** Thin curved sheet with real thickness; faces unshared so edges stay crisp. */
function sheet(h: number, inset: number) {
  const w = SHEET_W / 2 - inset
  const d = SHEET_D / 2 - inset
  const SX = 64
  const SZ = 28
  const pos: number[] = []
  const idx: number[] = []
  const v = new THREE.Vector3()
  const grid = (nx: number, nz: number, f: (u: number, t: number) => THREE.Vector3, flip: boolean) => {
    const base = pos.length / 3
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const p = f(i / nx, j / nz)
        pos.push(p.x, p.y, p.z)
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = base + j * (nx + 1) + i
        const b = a + 1
        const c = a + nx + 1
        const e = c + 1
        if (flip) idx.push(a, b, c, b, e, c)
        else idx.push(a, c, b, b, c, e)
      }
  }
  grid(SX, SZ, (u, t) => surface(-w + 2 * w * u, -d + 2 * d * t, h, v), false)
  grid(SX, SZ, (u, t) => surface(-w + 2 * w * u, -d + 2 * d * t, 0, v), true)
  const sides: [(s: number) => [number, number], number, boolean][] = [
    [(s) => [-w + 2 * w * s, d], SX, true],
    [(s) => [-w + 2 * w * s, -d], SX, false],
    [(s) => [w, -d + 2 * d * s], SZ, false],
    [(s) => [-w, -d + 2 * d * s], SZ, true],
  ]
  for (const [edge, n, flip] of sides)
    grid(n, 1, (s, t) => {
      const [x, z] = edge(s)
      return surface(x, z, h * t, v)
    }, flip)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

type Props = {
  /** top of the car body (world y) and the car's paint colour */
  carTop: number
  paintColor: THREE.Color
}

/**
 * "Engineered in layers": seven car-sized 3D sheets (film on top, factory paint below) rise out of
 * the car one by one, top coat first, stack above it with labelled leader lines, then sink back in.
 * HeroScene hides the installed film while this runs (see `layersActive`).
 */
export function CarLayers({ carTop, paintColor }: Props) {
  const { camera, size } = useThree()

  const built = useMemo(() => {
    const group = new THREE.Group()
    group.visible = false
    const n = LAYERS.length
    const thick = (l: (typeof LAYERS)[number]) => l.thickness * 1.6 // a touch thicker at this scale
    const sheets = LAYERS.map((l, k) => {
      const film = l.kind === 'film'
      let mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial
      let opacity = 1
      if (film || l.id === 'clear') {
        const tint: Record<string, [string, number]> = {
          top: ['#dcecff', 0.3],
          tpu: ['#7fb2ff', 0.34],
          adhesive: ['#f2c14e', 0.42],
          clear: ['#cfdcf6', 0.32],
        }
        const [c, o] = tint[l.id]
        opacity = o
        mat = new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })
      } else if (l.id === 'base') {
        mat = new THREE.MeshPhysicalMaterial({ color: paintColor, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true })
      } else if (l.id === 'primer') {
        mat = new THREE.MeshStandardMaterial({ color: '#4e535b', roughness: 0.85, transparent: true })
      } else {
        mat = new THREE.MeshStandardMaterial({ color: '#8d939b', metalness: 1, roughness: 0.32, transparent: true })
      }
      const mesh = new THREE.Mesh(sheet(thick(l), film ? 0.03 : 0), mat)
      mesh.renderOrder = 20 + (n - k)
      group.add(mesh)
      // target height: metal lowest, top coat highest
      const target = carTop + CLEARANCE + (n - 1 - k) * GAP
      // label anchors along the sheet's right-hand edges (local, before lift)
      const anchors: THREE.Vector3[] = []
      const w = SHEET_W / 2
      const d = SHEET_D / 2
      for (let i = 0; i <= 8; i++) {
        anchors.push(surface(w, -d + (2 * d * i) / 8, thick(l) / 2, new THREE.Vector3()))
        anchors.push(surface(-w + (2 * w * i) / 8, d, thick(l) / 2, new THREE.Vector3()))
      }
      return { k, mesh, mat, opacity, target, anchors, y: 0 }
    })
    return { group, sheets, start: carTop * 0.55 }
  }, [carTop, paintColor])

  const v = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const B = built
    const t = storyClock.t - STORY.layers
    const on = storyClock.animate && layersActive(t)
    B.group.visible = on
    const root = layerOverlay.root
    if (!on) {
      if (root) root.style.opacity = '0'
      return
    }
    const n = B.sheets.length
    for (const s of B.sheets) {
      // rise: top coat first; sink: metal first, so the stack folds back down from the bottom
      const up = ease(clamp01((t - (LT.rise[0] + s.k * LT.stagger)) / LT.rise[1]))
      const down = ease(clamp01((t - (LT.collapse[0] + (n - 1 - s.k) * LT.stagger)) / LT.collapse[1]))
      const k = up * (1 - down)
      s.y = THREE.MathUtils.lerp(B.start, s.target, k)
      s.mesh.position.y = s.y
      s.mesh.scale.setScalar(THREE.MathUtils.lerp(0.82, 1, k))
      s.mat.opacity = s.opacity * clamp01(k * 3)
      s.mesh.visible = k > 0.002
    }

    // labels: rightmost projected edge point of each sheet, text lined up in a column
    const labels = ease(clamp01((t - LT.labels[0]) / LT.labels[1])) * (1 - ease(clamp01((t - (LT.collapse[0] - 0.4)) / 0.35)))
    if (root) root.style.opacity = labels.toFixed(3)
    if (labels <= 0.01) return
    const cam = camera as THREE.PerspectiveCamera
    const pts = B.sheets.map((s) => {
      let best: [number, number] = [-Infinity, 0]
      for (const a of s.anchors) {
        v.copy(a)
        v.y += s.y
        v.project(cam)
        const sx = (v.x * 0.5 + 0.5) * size.width
        if (sx > best[0]) best = [sx, (-v.y * 0.5 + 0.5) * size.height]
      }
      return best
    })
    const narrow = size.width < 560
    const column = Math.min(size.width - (narrow ? 112 : 190), Math.max(...pts.map((q) => q[0])) + (narrow ? 12 : 28))
    layerOverlay.rows.forEach((el, r) => {
      if (!el || !pts[r]) return
      const [x, y] = pts[r]
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      el.style.setProperty('--line', `${Math.max(8, column - x).toFixed(1)}px`)
    })
  })

  return <primitive object={built.group} />
}
