import * as THREE from 'three'
import type { SceneName } from './store'

/**
 * Camera views, orbiting the car (it faces +x): azimuth from the side (0 = side view from +z,
 * PI/2 = head-on), polar angle from vertical, distance, and the look-at point.
 * The hero uses scroll keyframes; each later page scene has its own view. HeroScene eases between them.
 */
export type View = { az: number; pol: number; dist: number; lx: number; ly: number; lz: number }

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
  // landscape: while act 1's text is pinned on the left, pull back so the car fits in the right two thirds
  const room = aspect < 1 ? 1 : 1 + 0.15 * act1Text(u)
  out.dist = (aspect < 1 ? v(4) : v(3)) * room
  out.lx = v(6) + install * (aspect < 1 ? 1.1 : 0.7)
  out.ly = v(5)
  out.lz = 0
  return out
}

/**
 * Page scene views. Azimuth keeps increasing down the page, so the camera orbits the car
 * continuously as you scroll. p is the progress through the section (0..1).
 */
export function sceneView(scene: SceneName, p: number, aspect: number, out: View) {
  const portrait = aspect < 1 ? 1.3 : 1
  out.lz = 0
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
      return rest(2.6, 3.0)
    case 'products': // finder and compare view (product rows have their own views: productView)
      return rest(2.85, 3.25)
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

/**
 * The intro (before any scroll): the car parked at the start of its drive, three-quarter front.
 * HeroScene blends from this into the act 1 keyframes over the first bit of scroll (`introWeight`).
 */
export function introView(carX: number, aspect: number, out: View) {
  out.az = 1.0
  out.pol = 1.33
  out.dist = aspect < 1 ? 10.5 : 8.6
  out.lx = carX
  out.ly = 0.62
  out.lz = 0
  return out
}

/**
 * Product rows (Products section). Front-left three-quarter close-up of the bonnet's front edge for the
 * paint protection films (layer X-ray), and the left side glass for the window film. `anchor` comes from
 * the car (HeroScene). Azimuths sit next to the Partners/Products resting views, so the camera swing is small.
 */
export function productView(kind: 'ppf' | 'window', anchor: THREE.Vector3, p: number, aspect: number, out: View) {
  const portrait = aspect < 1
  if (kind === 'ppf') {
    out.az = 2.2 + (p - 0.5) * 0.18
    out.pol = 1.08
    out.dist = portrait ? 2.35 : 2.1
    out.lx = anchor.x - 0.05
    out.ly = anchor.y + 0.12
    out.lz = anchor.z
  } else {
    // front-left three-quarter, so rays bouncing off the side glass read as a V (head-on they would overlap)
    out.az = 2.45 + (p - 0.5) * 0.12
    out.pol = 1.28
    out.dist = portrait ? 4.6 : 3.7
    out.lx = anchor.x
    out.ly = anchor.y
    out.lz = anchor.z
  }
  return out
}

/** Lens shift for the product rows: subject to the right of the text card (top half on portrait screens). */
/**
 * (portrait: the X-ray is nudged left so the labels on its right fit; the window film's card is taller,
 * so its glass sits higher)
 */
export const productShift = (aspect: number, kind: 'ppf' | 'window') =>
  aspect >= 1 ? { x: -0.17, y: 0 } : kind === 'ppf' ? { x: 0.16, y: 0.06 } : { x: 0, y: 0.2 }

/** 1 while the pinned act 1 text is up (it fades at u 0.72..0.88, see ACT1_OUT), easing to 0 by u 0.92. */
const act1Text = (u: number) => 1 - THREE.MathUtils.smoothstep(u, 0.7, 0.92)

/** 1 before any scroll, 0 once act 1 is under way. */
export const introWeight = (u: number) => 1 - THREE.MathUtils.smoothstep(u, 0, 0.22)

/**
 * Lens shift (fraction of the frame) so the car clears the pinned intro/act 1 text: to the right on landscape
 * screens (text on the left), into the top half on portrait screens (text at the bottom). Eases out as act 1 ends.
 */
export function lensShift(u: number, aspect: number) {
  const k = introWeight(u)
  const act1 = act1Text(u)
  if (aspect >= 1) return { x: -(0.13 * k + 0.16 * (1 - k)) * act1, y: 0 }
  return { x: 0, y: (0.17 * k + 0.1 * (1 - k)) * act1 }
}

const _t = new THREE.Vector3()

export function applyView(v: View, cam: THREE.PerspectiveCamera) {
  _t.set(v.lx, v.ly, v.lz)
  cam.position
    .set(Math.sin(v.pol) * Math.sin(v.az), Math.cos(v.pol), Math.sin(v.pol) * Math.cos(v.az))
    .multiplyScalar(v.dist)
    .add(_t)
  cam.lookAt(_t)
}
