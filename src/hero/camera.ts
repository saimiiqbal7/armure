import * as THREE from 'three'
import type { SceneName } from './store'

/**
 * Camera views, orbiting the car (it faces +x): azimuth from the side (0 = side view from +z,
 * PI/2 = head-on), polar angle from vertical, distance, and the look-at point.
 * The hero uses scroll keyframes; each later page scene has its own view. HeroScene eases between them.
 */
export type View = { az: number; pol: number; dist: number; lx: number; ly: number }

type Key = [u: number, az: number, pol: number, dist: number, distPortrait: number, lookY: number, lookX: number]

const KEYS: Key[] = [
  // 1. without film: side-on as the car drives in from the left, swinging round to the chipped nose
  [0.0, 0.5, 1.36, 9.4, 12.5, 0.6, 0],
  [0.85, 0.72, 1.3, 7.2, 8.6, 0.6, 0],
  // 2. the rewind stays close so the chips are seen coming off...
  [1.1, 0.7, 1.3, 7.6, 9.0, 0.62, 0],
  // ...then the install: pull back and up so the roll, the sheet and the car all fit
  [1.26, 0.42, 1.12, 11.5, 15.5, 1.2, 0],
  [1.48, 0.3, 1.04, 12, 16.5, 1.45, 0],
  [1.64, 0.3, 1.06, 11.5, 16, 1.3, 0],
  [1.82, 0.52, 1.2, 9.6, 12.5, 0.85, 0],
  [1.97, 0.74, 1.3, 9.2, 10.5, 0.6, 0],
  // 3. with film: swoop down to a low shot on the nose, tracking slowly along it as the stones hit
  [2.14, 1.15, 1.42, 6.0, 7.8, 0.55, 1.2],
  [2.9, 0.86, 1.47, 5.2, 6.8, 0.5, 1.5],
  [3.0, 0.84, 1.47, 5.2, 6.8, 0.5, 1.5],
]

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}

/** Hero view for story position u (Catmull-Rom through the keyframes). */
export function heroView(u: number, aspect: number, out: View) {
  let i = 0
  while (i < KEYS.length - 2 && u > KEYS[i + 1][0]) i++
  const a = KEYS[Math.max(0, i - 1)]
  const b = KEYS[i]
  const c = KEYS[i + 1]
  const d = KEYS[Math.min(KEYS.length - 1, i + 2)]
  const t = THREE.MathUtils.clamp((u - b[0]) / (c[0] - b[0] || 1), 0, 1)
  const v = (k: number) => cr(a[k], b[k], c[k], d[k], t)
  // install: aim between the car and the roll ahead of its nose; portrait also looks more along the car
  const install = THREE.MathUtils.smoothstep(u, 1.14, 1.3) * (1 - THREE.MathUtils.smoothstep(u, 1.62, 1.86))
  out.az = v(1) + (aspect < 1 ? install * 0.75 : 0)
  out.pol = v(2)
  out.dist = aspect < 1 ? v(4) : v(3)
  out.lx = v(6) + install * (aspect < 1 ? 1.1 : 0.7)
  out.ly = v(5)
  return out
}

/**
 * Page scene views. Azimuth keeps increasing down the page, so the camera orbits the car
 * continuously as you scroll. p is the progress through the section (0..1).
 */
export function sceneView(scene: SceneName, p: number, aspect: number, out: View) {
  const portrait = aspect < 1 ? 1.3 : 1
  const set = (az: number, pol: number, dist: number, ly = 0.6, lx = 0) => {
    out.az = az
    out.pol = pol
    out.dist = dist * portrait
    out.lx = lx
    out.ly = ly
    return out
  }
  // Resting pose for sections without an effect: eye level, a little back, a gentle drift.
  const rest = (az0: number, az1: number) => set(az0 + (az1 - az0) * p, REST_POL, REST_DIST)
  switch (scene) {
    case 'podcast': // resting, slow drift
      return rest(0.95, 1.9)
    case 'about': // showroom light sweep along the flank
      return set(1.9 + p * 0.7, 1.32, 8.2)
    case 'partners': // resting, slow drift
      return rest(2.6, 3.7)
    case 'products': // close orbit while the finish changes
      return set(3.7 + p * 2.3, 1.3, 7.6)
    case 'warranty': // resting, slow drift
      return rest(6.0, 7.15)
    case 'installers': // low, ahead of the car as it drives at us
      return set(7.15 + p * 0.25, 1.42, 7.4, 0.55)
    case 'band': // car moment: slow turntable under the studio lights
      return set(7.4 + p * 1.0, 1.36, 7.4)
    case 'contact': // parked, facing you, lights on
      return set(8.0, 1.4, 7.8, 0.55)
    default:
      return set(0.72, 1.3, 7.2)
  }
}

/** Resting view (sections without a car effect). */
const REST_POL = 1.3
const REST_DIST = 8.4

const _t = new THREE.Vector3()

export function applyView(v: View, cam: THREE.PerspectiveCamera) {
  _t.set(v.lx, v.ly, 0)
  cam.position
    .set(Math.sin(v.pol) * Math.sin(v.az), Math.cos(v.pol), Math.sin(v.pol) * Math.cos(v.az))
    .multiplyScalar(v.dist)
    .add(_t)
  cam.lookAt(_t)
}
