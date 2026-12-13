import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { page, type Finish, type SceneName } from './store'
import { frames } from './frames'

/** Smoothed 0..1 weight of each page scene (1 while it is the active one). Read by HeroScene too. */
export const weights: Record<SceneName, number> = {
  hero: 1,
  podcast: 0,
  about: 0,
  partners: 0,
  products: 0,
  warranty: 0,
  installers: 0,
  band: 0,
  contact: 0,
}

/** Distance the car has "driven" in the installers section (metres), so HeroScene can roll the wheels. */
export const roadTravel = { d: 0 }

/** Paint/glass targets per product finish. */
const FINISHES: Record<Finish, { color?: number; rough: number; metal: number; coat: number; coatRough: number; tint: number }> = {
  gloss: { rough: 0.3, metal: 0.6, coat: 1, coatRough: 0.04, tint: 0 },
  black: { color: 0x06070a, rough: 0.18, metal: 0.35, coat: 1, coatRough: 0.02, tint: 0 },
  // clearcoat never reaches 0: crossing zero would recompile the paint shader mid-scroll
  matte: { rough: 0.68, metal: 0.25, coat: 0.03, coatRough: 1, tint: 0 },
  tint: { rough: 0.3, metal: 0.6, coat: 1, coatRough: 0.04, tint: 1 },
}

function glow(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.3, color)
  r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

const spriteMat = (map: THREE.Texture) =>
  new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false })

type Props = {
  car: THREE.Object3D
  paint: THREE.MeshPhysicalMaterial
  glass: THREE.MeshPhysicalMaterial[]
  box: THREE.Box3
  reduced: boolean
  /** Touch device: clearcoat and glass transmission stay off (HeroScene), so finishes skip them. */
  isTouch: boolean
}

const _m = new THREE.Matrix4()
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)

/**
 * What happens to the car after the hero. Sections not listed here (podcast, partners, warranty,
 * the car moment) have no effect: the car rests under the studio lights while the camera drifts.
 *   about       a showroom light sweeping along the bodywork
 *   products    the car's finish follows the product row in view (gloss, black, matte, tinted glass)
 *   installers  the car drives: road markings stream past (HeroScene adds the dust)
 *   contact     parked, headlights on
 * All lights exist from the start (intensity 0 when idle) so nothing recompiles mid-scroll.
 */
export function PageFx({ car, paint, glass, box, reduced, isTouch }: Props) {
  const camera = useThree((s) => s.camera)
  const st = useRef({ road: 0, roadT: 0, roadOn: false })

  const fx = useMemo(() => {
    const group = new THREE.Group()

    // about: sweeping showroom light
    const sweep = new THREE.PointLight(0xfff1dc, 0, 7, 2)
    group.add(sweep)

    // contact: headlights
    const hx = box.max.x - 0.2
    const hy = box.min.y + (box.max.y - box.min.y) * 0.47
    const hz = box.max.z * 0.62
    const beamGeo = new THREE.ConeGeometry(1.1, 5, 32, 1, true).translate(0, -2.5, 0).rotateZ(Math.PI / 2)
    const beamMat = new THREE.MeshBasicMaterial({ color: '#fff1c9', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    const headTex = glow('rgba(255,236,190,0.9)')
    const heads = [-1, 1].map((sgn) => {
      const spot = new THREE.SpotLight(0xfff1d0, 0, 14, 0.42, 0.55, 1.5)
      spot.position.set(hx, hy, sgn * hz)
      spot.target.position.set(hx + 5, 0, sgn * hz * 1.4)
      const bulb = new THREE.Sprite(spriteMat(headTex))
      bulb.position.set(hx + 0.08, hy, sgn * hz)
      const beam = new THREE.Mesh(beamGeo, beamMat)
      beam.position.set(hx + 0.05, hy, sgn * hz)
      beam.rotation.z = -0.08
      group.add(spot, spot.target, bulb, beam)
      return { spot, bulb, beam }
    })

    // installers: road markings
    const LANES = [-1.6, 1.6]
    const PER = 11
    const dashes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.5, 0.01, 0.09),
      new THREE.MeshBasicMaterial({ color: '#d9dde6', transparent: true, opacity: 0, toneMapped: false }),
      LANES.length * PER,
    )
    dashes.frustumCulled = false
    for (let i = 0; i < LANES.length * PER; i++) dashes.setMatrixAt(i, ZERO)
    group.add(dashes)

    return { group, sweep, heads, beamMat, dashes, LANES, PER, glassBase: glass.map((g) => ({ color: g.color.clone(), opacity: g.opacity, transmission: g.transmission })), paintBase: paint.color.clone() }
  }, [box, glass, paint])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    // animation clock: advanced by HeroScene, stops while the page is still (frames.ts)
    const now = frames.t
    const S = st.current
    let busy = false
    /** Ease `cur` towards `tgt`, snapping when close so the demand frameloop can settle. */
    const ease = (cur: number, tgt: number, k: number, eps = 1e-3) => {
      if (Math.abs(tgt - cur) < eps) return tgt
      busy = true
      return cur + (tgt - cur) * k
    }
    const easeColor = (c: THREE.Color, tgt: THREE.Color, k: number) => {
      if (Math.abs(c.r - tgt.r) + Math.abs(c.g - tgt.g) + Math.abs(c.b - tgt.b) < 2e-3) c.copy(tgt)
      else {
        busy = true
        c.lerp(tgt, k)
      }
    }
    const k = 1 - Math.exp(-dt * 2.5)
    for (const name in weights) {
      const n = name as SceneName
      weights[n] = ease(weights[n], page.scene === n ? 1 : 0, k)
    }
    const W = weights

    // about: light sweeps along the flank on the camera's side
    fx.sweep.intensity = W.about * 55
    if (W.about > 0.01) fx.sweep.position.set(Math.sin(now * (reduced ? 0 : 0.7)) * 3.2, 2.3, camera.position.z > 0 ? 2.1 : -2.1)

    // products: finish follows the product row in view (gloss outside the rows)
    const target = FINISHES[page.finish]
    const kf = 1 - Math.exp(-dt * 3)
    easeColor(paint.color, target.color !== undefined ? _c.set(target.color) : fx.paintBase, kf)
    paint.roughness = ease(paint.roughness, target.rough, kf)
    paint.metalness = ease(paint.metalness, target.metal, kf)
    if (!isTouch) {
      paint.clearcoat = ease(paint.clearcoat, target.coat, kf)
      paint.clearcoatRoughness = ease(paint.clearcoatRoughness, target.coatRough, kf)
    }
    glass.forEach((g, i) => {
      const b = fx.glassBase[i]
      easeColor(g.color, target.tint ? _c.set(0x0a0d14) : b.color, kf)
      g.opacity = ease(g.opacity, target.tint ? 0.9 : b.opacity, kf)
      // transmission never crosses zero (that would recompile the glass shader); it is 0 throughout on touch
      if (!isTouch) g.transmission = ease(g.transmission, target.tint ? 0.1 : b.transmission, kf)
    })

    // installers: road markings stream past the car, which bobs a little
    const wi = W.installers
    if (wi > 0.01 || S.roadOn) {
      S.roadOn = wi > 0.01
      // the installers route map boosts the drive while its dot travels between cities
      S.road += (now - S.roadT) * 16 * wi * (1 + 2.5 * page.driveBoost)
      roadTravel.d = S.road
      const mat = fx.dashes.material as THREE.MeshBasicMaterial
      mat.opacity = 0.75 * wi
      fx.LANES.forEach((z, l) =>
        Array.from({ length: fx.PER }).forEach((_, i) => {
          const x = ((((i * 3 - S.road) % 33) + 33) % 33) - 16.5
          fx.dashes.setMatrixAt(l * fx.PER + i, _m.makeTranslation(x, 0.006, z))
        }),
      )
      fx.dashes.instanceMatrix.needsUpdate = true
    }
    S.roadT = now
    car.position.y = reduced ? 0 : wi * 0.008 * Math.sin(now * 13)

    // contact: headlights on
    const wc = W.contact
    fx.beamMat.opacity = 0.06 * wc
    fx.heads.forEach((h) => {
      h.spot.intensity = 40 * wc
      h.bulb.material.opacity = wc
      h.bulb.scale.setScalar(0.5 + 0.05 * Math.sin(now * 3))
      h.bulb.visible = h.beam.visible = wc > 0.01
    })

    frames.fxBusy = busy
  })

  return <primitive object={fx.group} />
}

const _c = new THREE.Color()
