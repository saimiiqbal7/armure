import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
// three's own loader, so it matches the transcoder copied from the same three.js version
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { createFilmMaterial, MAXH } from './filmMaterial'
import { DRIVE, INSTALL, SCREENS, STORM_HITS, STORM_SECONDS, clamp01, driveX, easeInOut, phase, smooth } from './stages'
import { heroStore, page, scrollStory } from './store'
import { FilmRoll } from './FilmRoll'
import { applyView, heroView, introView, introWeight, lensShift, productShift, productView, sceneView, type View } from './camera'
import { filmById } from '../data/films'
import { LayerXRay } from './LayerXRay'
import { WindowRays } from './WindowRays'
import { PageFx, roadTravel, weights } from './PageFx'
import { rollWheels, splitWheels } from './wheels'
import { ambientFactor, frames } from './frames'

export const CAR_URL = '/car.glb'
/** Self-hosted Basis transcoder for the model's KTX2 textures (scripts/copy-decoders.mjs). */
const BASIS_PATH = '/decoders/basis/'

let ktx2: KTX2Loader | null = null
/**
 * Loader setup for the model (scripts/optimize-models.ts): meshopt geometry (decoder embedded in the bundle),
 * KTX2 textures (self-hosted transcoder). Draco is off, so drei never reaches for its default CDN decoder.
 */
const useCar = (gl: THREE.WebGLRenderer) =>
  useGLTF(CAR_URL, false, true, (loader) => {
    if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath(BASIS_PATH).detectSupport(gl)
    ;(loader as unknown as { setKTX2Loader: (l: KTX2Loader) => void }).setKTX2Loader(ktx2)
  })

/** Paint meshes are detected by material name (prototype rule). */
const PAINT_RE = /paint|main_color|carbody/i

type Target = { p: THREE.Vector3; n: THREE.Vector3 }

type Props = {
  /** prefers-reduced-motion: no easing on the scroll scrub, no dust. */
  reduced: boolean
  /** Fixed-frame render for the poster/OG script: the opening frame, no motion. */
  capture?: boolean
  /** With capture: the car parked in the middle rather than at the start of its drive (OG image). */
  parked?: boolean
  /**
   * Touch-first device. Turns off the expensive extras: glass transmission (an extra full-scene render
   * pass every frame), clearcoat on the paint and the film roll, and halves the shadow map and the dust.
   */
  isTouch?: boolean
}

const rand = THREE.MathUtils.randFloat

/** Small seeded RNG so both storms (and every visit) replay the same stones. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Hit = {
  tg: Target
  /** impact time within the storm (virtual seconds) */
  h: number
  /** flight duration */
  f: number
  start: THREE.Vector3
  bounce: THREE.Vector3
  spin: THREE.Vector3
  scale: number
  chip: THREE.Matrix4
}

/** One piece of gravel: flies from start to end, then bounces (lands) or carries on (misses). */
type Grit = {
  h: number
  f: number
  start: THREE.Vector3
  end: THREE.Vector3
  bounce: THREE.Vector3
  lands: boolean
  pit: THREE.Matrix4 | null
  scale: number
  spin: THREE.Vector3
}
/** Gravel per storm (half on touch devices). */
const GRAVEL = 420
const GRAVEL_TOUCH = 200

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _z = new THREE.Vector3(0, 0, 1)
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)
const _intro: View = { az: 0, pol: 0, dist: 0, lx: 0, ly: 0, lz: 0 }

/**
 * Scroll-driven port of reference/index.html: studio, car + film, rocks, dust and chips.
 * Story position comes from the page scroll (scrollStory); every effect is a pure function of it,
 * so the story plays forwards and backwards with the scrollbar.
 */
export function HeroScene({ reduced, capture, parked, isTouch = false }: Props) {
  const { gl, scene, camera, size } = useThree()
  const gltf = useCar(gl)

  // ---- scene basics: background, fog, studio environment -------------------
  useLayoutEffect(() => {
    scene.background = new THREE.Color(0x070c1f)
    scene.fog = new THREE.Fog(0x070c1f, 12, 26)
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = new THREE.Scene()
    envScene.add(
      new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0b1330, side: THREE.BackSide })),
    )
    ;[
      [0, 8, 0, 12, 3],
      [9, 3, 0, 2, 10],
      [-9, 4, 3, 2, 8],
      [0, 3, -9, 10, 2],
    ].forEach(([x, y, z, w, h]) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }))
      p.position.set(x, y, z)
      p.lookAt(0, 0, 0)
      envScene.add(p)
    })
    const env = pmrem.fromScene(envScene, 0.04).texture
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  // Portrait screens get a wider lens (prototype resize rule).
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    // Prototype rule (52° portrait / 36° landscape), widened on very narrow phones so the nose stays in frame.
    cam.fov = aspect < 0.6 ? 58 : aspect < 1 ? 52 : 36
    cam.updateProjectionMatrix()
  }, [camera, size])

  // ---- car + film (setupCar) ------------------------------------------------
  const rig = useMemo(() => {
    const { material: filmMat, hitArr } = createFilmMaterial()
    const paint = new THREE.MeshPhysicalMaterial({ color: 0x1b3ccf, metalness: 0.6, roughness: 0.3, clearcoat: isTouch ? 0 : 1, clearcoatRoughness: 0.04 })
    const car = new THREE.Group()
    const films: THREE.Mesh[] = []
    const paintMeshes: THREE.Mesh[] = []
    const targets: Target[] = []

    // Clone: setup mutates the scene graph, and StrictMode may run this twice.
    const root = gltf.scene.clone(true)
    const pivot = new THREE.Group()
    pivot.add(root)
    car.add(pivot)
    car.updateMatrixWorld(true)
    let box = new THREE.Box3().setFromObject(pivot)
    let size = box.getSize(new THREE.Vector3())
    if (size.z > size.x) {
      pivot.rotation.y = Math.PI / 2
      pivot.updateMatrixWorld(true)
    }
    // find the front: the roof's highest point sits behind the middle of the car
    {
      const all: THREE.Mesh[] = []
      root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh)
      })
      const bb = new THREE.Box3().setFromObject(pivot)
      const cz = (bb.min.z + bb.max.z) / 2
      const rc = new THREE.Raycaster()
      let best = -1e9
      let bx = 0
      for (let i = 1; i < 40; i++) {
        const x = bb.min.x + ((bb.max.x - bb.min.x) * i) / 40
        rc.set(new THREE.Vector3(x, bb.max.y + 5, cz), new THREE.Vector3(0, -1, 0))
        const h = rc.intersectObjects(all, false)[0]
        if (h && h.point.y > best) {
          best = h.point.y
          bx = x
        }
      }
      if (bx > (bb.min.x + bb.max.x) / 2) {
        pivot.rotation.y += Math.PI
        pivot.updateMatrixWorld(true)
      }
    }
    box = new THREE.Box3().setFromObject(pivot)
    size = box.getSize(new THREE.Vector3())
    const s = 4.6 / size.x
    pivot.scale.setScalar(s)
    pivot.updateMatrixWorld(true)
    box = new THREE.Box3().setFromObject(pivot)
    const c = box.getCenter(new THREE.Vector3())
    pivot.position.set(-c.x, -box.min.y, -c.z)
    pivot.updateMatrixWorld(true)
    box = new THREE.Box3().setFromObject(pivot)
    filmMat.uniforms.uFront.value = box.max.x
    filmMat.uniforms.uBack.value = box.min.x

    const glass: THREE.MeshPhysicalMaterial[] = []
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      // window glass: the transmissive material named "Material" (tinted for the Window Film product)
      const gm = mesh.material as THREE.MeshPhysicalMaterial
      if (gm && gm.name === 'Material' && gm.isMeshPhysicalMaterial && !glass.includes(gm)) {
        // transmission makes three.js render the whole scene again into a texture every frame
        if (isTouch) gm.transmission = 0
        glass.push(gm)
      }
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      if (mats.some((m) => m && PAINT_RE.test(m.name))) {
        mesh.material = paint
        paintMeshes.push(mesh)
      }
    })
    paintMeshes.forEach((o) => {
      const f = new THREE.Mesh(o.geometry, filmMat)
      f.renderOrder = 5
      f.frustumCulled = false
      f.castShadow = false
      f.receiveShadow = false
      o.add(f)
      films.push(f)
    })
    if (paintMeshes[0]) {
      const ws = paintMeshes[0].matrixWorld.getMaxScaleOnAxis()
      filmMat.uniforms.uInf.value = 0.008 / ws
    }
    // the four wheels, split out of the tyre and hubcap meshes so they can roll (screen 1 drive, installers)
    const wheels = splitWheels(car)

    // anchors for the product rows: the bonnet's front-left edge (layer X-ray) and the left side glass (window film)
    const bonnet = { p: new THREE.Vector3(box.max.x - 0.62, box.max.y * 0.62, -0.34), n: new THREE.Vector3(0, 1, 0) }
    {
      const rc = new THREE.Raycaster(new THREE.Vector3(box.max.x - 0.62, box.max.y + 2, -0.34), new THREE.Vector3(0, -1, 0))
      const h = rc.intersectObjects(paintMeshes, false)[0]
      if (h?.face) {
        bonnet.p.copy(h.point)
        bonnet.n.copy(h.face.normal).transformDirection(h.object.matrixWorld)
        if (bonnet.n.y < 0) bonnet.n.negate()
      }
    }
    const sideGlass = new THREE.Vector3(-0.25, box.max.y * 0.8, box.min.z * 0.9)
    {
      const glassMeshes: THREE.Object3D[] = []
      root.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh && glass.includes(m.material as THREE.MeshPhysicalMaterial)) glassMeshes.push(m)
      })
      const rc = new THREE.Raycaster(new THREE.Vector3(-0.25, box.max.y * 0.8, box.min.z - 2), new THREE.Vector3(0, 0, 1))
      const h = rc.intersectObjects(glassMeshes, false)[0]
      if (h) sideGlass.copy(h.point)
    }

    // impact targets: front-facing paint seen from ahead
    const ray = new THREE.Raycaster()
    for (let i = 0; i < 600 && targets.length < 70; i++) {
      const x = rand(box.min.x + 1.5, box.max.x)
      const z = rand(box.min.z * 0.85, box.max.z * 0.85)
      ray.set(new THREE.Vector3(x + 3, 4, z), new THREE.Vector3(-0.75, -1, 0).normalize())
      const h = ray.intersectObjects(paintMeshes, false)[0]
      if (h && h.face) {
        const n = h.face.normal.clone().transformDirection(h.object.matrixWorld)
        if (n.x > -0.1 && n.y > -0.2) targets.push({ p: h.point.clone(), n })
      }
    }
    return { car, filmMat, hitArr, films, paintMeshes, targets, box, paint, glass, wheels, bonnet, sideGlass }
  }, [gltf, isTouch])


  // ---- storm schedule: the same 60 stones for both storms ------------------------------------
  const storm = useMemo(() => {
    const rng = mulberry32(7)
    const r = (a: number, b: number) => a + (b - a) * rng()
    const hits: Hit[] = []
    const n = rig.targets.length
    for (let i = 0; i < STORM_HITS && n; i++) {
      const tg = rig.targets[Math.floor(rng() * n)]
      const h = 0.35 + (i / STORM_HITS) * (STORM_SECONDS - 1.2) + r(0, 0.1)
      const dir = new THREE.Vector3(1, r(0.15, 0.55), r(-0.35, 0.35)).normalize()
      const start = tg.p.clone().addScaledVector(dir, 9)
      const bounce = tg.p.clone().sub(start).normalize().multiplyScalar(14).reflect(tg.n).multiplyScalar(0.35).add(new THREE.Vector3(0, 2, 0))
      const scale = r(0.018, 0.04)
      _q.setFromUnitVectors(_z, tg.n)
      _q.multiply(new THREE.Quaternion().setFromAxisAngle(_z, r(0, 6)))
      const chip = new THREE.Matrix4().compose(tg.p.clone().addScaledVector(tg.n, 0.004), _q.clone(), new THREE.Vector3(scale, scale, scale))
      hits.push({ tg, h, f: r(0.45, 0.7), start, bounce, spin: new THREE.Vector3(r(0, 10), r(0, 10), r(0, 10)), scale: r(0.04, 0.09), chip })
    }
    hits.sort((a, b) => a.h - b.h)

    const rocks = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x5b5650, roughness: 0.95, flatShading: true }),
      hits.length,
    )
    rocks.castShadow = true
    rocks.frustumCulled = false
    const chipMat = new THREE.MeshBasicMaterial({ color: 0xd9d6cf, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, transparent: true })
    const chips = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 6), chipMat, hits.length)
    hits.forEach((hit, i) => chips.setMatrixAt(i, hit.chip))
    chips.count = 0
    chips.frustumCulled = false

    // gravel: a spray of small, darker, sharper pieces mixed in with the stones (own seed, so the stones
    // keep their schedule). About half hit the paint and leave a pinprick pit; the rest fly past the car.
    const grng = mulberry32(23)
    const gr = (a: number, b: number) => a + (b - a) * grng()
    const NG = isTouch ? GRAVEL_TOUCH : GRAVEL
    const gravel: Grit[] = []
    for (let i = 0; i < NG && n; i++) {
      const tg = rig.targets[Math.floor(grng() * n)]
      const lands = grng() < 0.5
      // gravel comes in clusters with the stones, so each impact reads as a stone plus a spray of grit
      const h = Math.max(0.15, hits[Math.floor(grng() * hits.length)].h + gr(-0.3, 0.12))
      const dir = new THREE.Vector3(1, gr(0.05, 0.35), gr(-0.5, 0.5)).normalize()
      // misses aim beside or under the nose and keep going
      const end = lands ? tg.p.clone() : tg.p.clone().add(new THREE.Vector3(gr(-0.3, 0.1), gr(-0.35, 0.05), gr(0.7, 1.3) * (grng() < 0.5 ? -1 : 1)))
      const start = end.clone().addScaledVector(dir, 8)
      const vel = end.clone().sub(start)
      const f = gr(0.28, 0.42)
      vel.divideScalar(f)
      const bounce = lands ? vel.clone().normalize().multiplyScalar(9).reflect(tg.n).multiplyScalar(0.3).add(new THREE.Vector3(0, 1.4, 0)) : vel
      let pit: THREE.Matrix4 | null = null
      if (lands) {
        const ps = gr(0.005, 0.009)
        _q.setFromUnitVectors(_z, tg.n)
        _q.multiply(new THREE.Quaternion().setFromAxisAngle(_z, gr(0, 6)))
        pit = new THREE.Matrix4().compose(tg.p.clone().addScaledVector(tg.n, 0.004), _q.clone(), new THREE.Vector3(ps, ps, ps))
      }
      gravel.push({ h, f, start, end, bounce, lands, pit, scale: gr(0.016, 0.034), spin: new THREE.Vector3(gr(4, 16), gr(4, 16), gr(4, 16)) })
    }
    gravel.sort((a, b) => a.h - b.h)
    const grit = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x57524b, roughness: 0.85, flatShading: true }),
      gravel.length,
    )
    grit.frustumCulled = false
    const landers = gravel.filter((g) => g.lands)
    const pits = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 5), chipMat, landers.length)
    landers.forEach((g, i) => pits.setMatrixAt(i, g.pit!))
    pits.count = 0
    pits.frustumCulled = false

    // dust puffs: a small burst where each stone strikes (per-particle alpha via RGBA vertex colours)
    const PUFF = isTouch ? 4 : 7
    const NP = hits.length * PUFF
    const pGeo = new THREE.BufferGeometry()
    const pPos = new Float32Array(NP * 3)
    const pCol = new Float32Array(NP * 4)
    const pVel = Array.from({ length: NP }, (_, i) => {
      const tn = hits[Math.floor(i / PUFF)].tg.n
      return new THREE.Vector3(r(-0.6, 0.2), r(0, 0.5), r(-0.5, 0.5)).addScaledVector(tn, r(0.4, 0.9)).multiplyScalar(r(0.5, 1.1))
    })
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 4))

    const DUST = isTouch ? 700 : 1400
    const dGeo = new THREE.BufferGeometry()
    const dPos = new Float32Array(DUST * 3)
    const dSpd = new Float32Array(DUST)
    for (let i = 0; i < DUST; i++) {
      dPos[i * 3] = rand(-4, 14)
      dPos[i * 3 + 1] = rand(0.05, 2.2)
      dPos[i * 3 + 2] = rand(-2.5, 2.5)
      dSpd[i] = rand(5, 11)
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3))
    // round, soft-edged dust (points are square by default, which shows in the close shots)
    const dot = document.createElement('canvas')
    dot.width = dot.height = 32
    const g = dot.getContext('2d')!
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.5, 'rgba(255,255,255,0.8)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 32, 32)
    const dMat = new THREE.PointsMaterial({ color: 0xb9ab92, size: 0.025, map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0, depthWrite: false })
    const dust = new THREE.Points(dGeo, dMat)
    dust.frustumCulled = false
    const dotTex = dMat.map!
    const puffMat = new THREE.PointsMaterial({ size: 0.2, map: dotTex, vertexColors: true, transparent: true, depthWrite: false })
    const puffs = new THREE.Points(pGeo, puffMat)
    puffs.frustumCulled = false

    // road haze: larger, softer dust drifting past (the fine dust alone barely shows on the dark studio)
    const HAZE = isTouch ? 70 : 140
    const hGeo = new THREE.BufferGeometry()
    const hPos = new Float32Array(HAZE * 3)
    const hSpd = new Float32Array(HAZE)
    for (let i = 0; i < HAZE; i++) {
      hPos[i * 3] = rand(-4, 14)
      hPos[i * 3 + 1] = rand(0.05, 1.4)
      hPos[i * 3 + 2] = rand(-2.6, 2.6)
      hSpd[i] = rand(3, 6)
    }
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3))
    const hMat = new THREE.PointsMaterial({ color: 0xc9bba0, size: 0.2, map: dotTex, transparent: true, opacity: 0, depthWrite: false })
    const haze = new THREE.Points(hGeo, hMat)
    haze.frustumCulled = false

    // rocks and chips travel with the car (screen 1 drive); the dust stays in the world
    const group = new THREE.Group()
    group.add(rocks, chips, grit, pits, puffs)
    const world = new THREE.Group()
    world.add(group, dust, haze)
    return { hits, rocks, chips, chipMat, DUST, dGeo, dPos, dSpd, dMat, group, world, gravel, grit, landers, pits, PUFF, pGeo, pPos, pCol, pVel, HAZE, hGeo, hPos, hSpd, hMat }
  }, [rig, isTouch])

  useEffect(() => {
    heroStore.set({ ready: true })
    return () => heroStore.set({ ready: false })
  }, [])

  const warm = useRef(false)
  const keyLight = useRef<THREE.DirectionalLight>(null)
  const idle = useRef(false)
  const view = useRef<View | null>(null)
  const lens = useRef({ x: 0, y: 0 })
  const want = useRef<View>({ az: 0, pol: 0, dist: 0, lx: 0, ly: 0, lz: 0 })
  const last = SCREENS.length

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!warm.current) {
      // compile the film shader up front (it is hidden until screen 2)
      warm.current = true
      rig.films.forEach((m) => (m.visible = true))
      state.gl.compile(rig.car, state.camera, state.scene)
    }
    // ambient motion (dust, sheen, light sweep, road) plays for a while after the last input, then slows to rest
    const amb = capture || reduced ? 0 : ambientFactor()
    const adt = dt * amb
    frames.t += adt
    const now = frames.t

    // ease the story position towards the scroll position (no easing for reduced motion)
    const S = scrollStory
    const target = capture ? 0 : THREE.MathUtils.clamp(S.target, 0, last)
    S.u = reduced ? target : Math.abs(target - S.u) < 1e-4 ? target : S.u + (target - S.u) * (1 - Math.exp(-dt * 5))
    const u = S.u

    const hero = page.scene === 'hero'

    // screen 1: the car drives in from the left and stops in the middle; the wheels roll with it
    const carX = parked ? 0 : hero || capture ? driveX(u) : 0
    rig.car.position.x = carX
    storm.group.position.x = carX
    rollWheels(rig.wheels, carX + roadTravel.d)
    if (keyLight.current) {
      // keep the shadow frustum on the car
      keyLight.current.position.x = 5 + carX
      keyLight.current.target.position.x = carX
      keyLight.current.target.updateMatrixWorld()
    }

    // screen-local progress
    const q1 = clamp01(u)
    const q2 = clamp01(u - 1)
    const q3 = clamp01(u - 2)
    const filmOn = u > 1 + INSTALL.seal[0]
    // storm time: screen 1 plays forwards, the start of screen 2 plays it backwards (the rewind),
    // screen 3 replays it on the filmed car
    const rew = phase(q2, INSTALL.rewind)
    const rewinding = u > 1 && u < 2 && rew < 1
    const tau = (u <= 1 ? q1 : u < 2 ? 1 - easeInOut(rew) : q3) * STORM_SECONDS
    const withFilm = u >= 2

    // rocks: in flight towards the target, then bouncing off
    const R = storm.rocks
    storm.hits.forEach((hit, i) => {
      const a = tau - (hit.h - hit.f)
      // (none before the first scroll: the intro shows the car calm and clean)
      const live = hero && ((u > 0.008 && u < 1) || rewinding || (u > 2 && u < 2.995)) && a > 0 && tau - hit.h < 1.2
      if (!live) return R.setMatrixAt(i, HIDDEN)
      if (tau < hit.h) _p.lerpVectors(hit.start, hit.tg.p, a / hit.f)
      else {
        const s = tau - hit.h
        _p.copy(hit.tg.p).addScaledVector(hit.bounce, s)
        _p.y -= 4.9 * s * s
        if (_p.y < 0.05) return R.setMatrixAt(i, HIDDEN)
      }
      _e.set(hit.spin.x * tau, hit.spin.y * tau, hit.spin.z * tau)
      _q.setFromEuler(_e)
      _s.setScalar(hit.scale)
      R.setMatrixAt(i, _m.compose(_p, _q, _s))
    })
    R.instanceMatrix.needsUpdate = true

    // gravel: same timing rules as the stones; landers bounce off, misses fly on past the car
    const stormOn = hero && ((u > 0.008 && u < 1) || rewinding || (u > 2 && u < 2.995))
    const Gm = storm.grit
    storm.gravel.forEach((g, i) => {
      const a = tau - (g.h - g.f)
      const s = tau - g.h
      if (!stormOn || a <= 0 || s > 0.7) return Gm.setMatrixAt(i, HIDDEN)
      if (s < 0) _p.lerpVectors(g.start, g.end, a / g.f)
      else {
        _p.copy(g.end).addScaledVector(g.bounce, s)
        _p.y -= 4.9 * s * s
        if (_p.y < 0.03) return Gm.setMatrixAt(i, HIDDEN)
      }
      _e.set(g.spin.x * tau, g.spin.y * tau, g.spin.z * tau)
      _q.setFromEuler(_e)
      _s.setScalar(g.scale)
      Gm.setMatrixAt(i, _m.compose(_p, _q, _s))
    })
    Gm.instanceMatrix.needsUpdate = true

    // chips: one per landed stone in screen 1 (plus a pinprick per landed gravel); the rewind takes them back off
    let landed = 0
    while (landed < storm.hits.length && storm.hits[landed].h <= tau) landed++
    storm.chips.count = withFilm ? 0 : landed
    storm.chips.visible = storm.chips.count > 0
    let pitted = 0
    while (pitted < storm.landers.length && storm.landers[pitted].h <= tau) pitted++
    storm.pits.count = withFilm ? 0 : pitted
    storm.pits.visible = storm.pits.count > 0

    // dust puffs where the stones strike (film or paint), fading over 0.8 s of storm time
    const PP = storm.pPos
    const PC = storm.pCol
    storm.hits.forEach((hit, i) => {
      const age = tau - hit.h
      const on = stormOn && !reduced && age > 0 && age < 0.8
      for (let k = 0; k < storm.PUFF; k++) {
        const j = i * storm.PUFF + k
        if (!on) {
          PC[j * 4 + 3] = 0
          continue
        }
        const v = storm.pVel[j]
        PP[j * 3] = hit.tg.p.x + v.x * age
        PP[j * 3 + 1] = hit.tg.p.y + v.y * age
        PP[j * 3 + 2] = hit.tg.p.z + v.z * age
        const fade = 1 - age / 0.8
        PC[j * 4] = 0.82
        PC[j * 4 + 1] = 0.76
        PC[j * 4 + 2] = 0.66
        PC[j * 4 + 3] = 0.7 * fade * fade
      }
    })
    storm.pGeo.attributes.position.needsUpdate = true
    storm.pGeo.attributes.color.needsUpdate = true

    // film: sealed on at the end of screen 2; gold ripples where stones hit it in screen 3
    const seal = phase(q2, INSTALL.seal)
    rig.filmMat.uniforms.uP.value = u >= 2 ? 1 : smooth(seal)
    rig.filmMat.uniforms.uT.value = now
    rig.films.forEach((m) => (m.visible = filmOn || !hero))
    let slot = 0
    for (let i = storm.hits.length - 1; i >= 0 && slot < MAXH; i--) {
      const hit = storm.hits[i]
      const age = tau - hit.h
      if (u > 2 && age >= 0 && age < 1.4) rig.hitArr[slot++].set(hit.tg.p.x, hit.tg.p.y, hit.tg.p.z, now - age)
    }
    for (; slot < MAXH; slot++) rig.hitArr[slot].set(0, -99, 0, -99)

    // dust: drifts in real time during both storms
    const inStorm = !reduced && !capture && hero && ((u > 0.02 && u < 0.97) || rewinding || u > 2.03)
    const drive = reduced ? 0 : weights.installers
    const dustTarget = Math.max(inStorm ? 0.75 : 0, drive * 0.6)
    storm.dMat.opacity = Math.abs(dustTarget - storm.dMat.opacity) < 0.003 ? dustTarget : THREE.MathUtils.lerp(storm.dMat.opacity, dustTarget, 1 - Math.exp(-dt * 3))
    storm.hMat.opacity = storm.dMat.opacity * 0.22
    if (storm.dMat.opacity > 0.01 && adt > 0) {
      const dPos = storm.dPos
      for (let i = 0; i < storm.DUST; i++) {
        // the dust streams the other way during the rewind
        dPos[i * 3] -= storm.dSpd[i] * adt * (rewinding ? -1.6 : 1)
        dPos[i * 3 + 1] += Math.sin(now * 3 + i) * 0.002
        if (dPos[i * 3] < -5) dPos[i * 3] = 14
        else if (dPos[i * 3] > 14) dPos[i * 3] = -5
      }
      storm.dGeo.attributes.position.needsUpdate = true
      const hPos = storm.hPos
      for (let i = 0; i < storm.HAZE; i++) {
        hPos[i * 3] -= storm.hSpd[i] * adt * (rewinding ? -1.6 : 1)
        hPos[i * 3 + 1] += Math.sin(now * 1.5 + i) * 0.0015
        if (hPos[i * 3] < -5) hPos[i * 3] = 14
        else if (hPos[i * 3] > 14) hPos[i * 3] = -5
      }
      storm.hGeo.attributes.position.needsUpdate = true
    }

    // camera: hero keyframes by story position, then one view per page scene (camera.ts), eased between
    const aspect = size.width / size.height
    if (hero || capture) {
      heroView(u, aspect, want.current)
      want.current.lx += carX * (aspect < 1 ? DRIVE.followPortrait : DRIVE.follow)
      // the intro view, blended out over the first bit of scroll
      const k = introWeight(u)
      if (k > 0) {
        introView(carX, aspect, _intro)
        for (const key of ['az', 'pol', 'dist', 'lx', 'ly', 'lz'] as const) want.current[key] += (_intro[key] - want.current[key]) * k
      }
    }
    else {
      // product rows: a close view of the bonnet edge (film layers) or the side glass (window film)
      const film = page.scene === 'products' && page.product ? filmById(page.product) : undefined
      if (film?.category === 'ppf') productView('ppf', rig.bonnet.p, page.productP, aspect, want.current)
      else if (film?.category === 'window') productView('window', rig.sideGlass, page.productP, aspect, want.current)
      else sceneView(page.scene, page.p, aspect, want.current)
    }
    if (!view.current) view.current = { ...want.current }
    const V = view.current
    const kc = capture || reduced ? 1 : 1 - Math.exp(-dt * (hero && weights.hero > 0.97 ? 12 : 2.2))
    let camMoving = false
    for (const key of ['az', 'pol', 'dist', 'lx', 'ly', 'lz'] as const) {
      const d = want.current[key] - V[key]
      // 5e-4 rad is ~4 mm at the camera's distance: invisible, and lets the frameloop settle sooner
      if (Math.abs(d) > 5e-4) camMoving = true
      V[key] = Math.abs(d) > 5e-4 ? V[key] + d * kc : want.current[key]
    }
    const cam = state.camera as THREE.PerspectiveCamera
    applyView(V, cam)
    // lens shift so the subject clears the text: the hero's pinned text, then the product cards
    const prod = !hero && page.scene === 'products' && page.product ? filmById(page.product) : undefined
    const shiftWant = hero || capture ? lensShift(u, aspect) : prod ? productShift(aspect, prod.category === 'window' ? 'window' : 'ppf') : { x: 0, y: 0 }
    const L = lens.current
    const kl = hero || capture ? 1 : 1 - Math.exp(-dt * 2.4)
    for (const a of ['x', 'y'] as const) {
      const d = shiftWant[a] - L[a]
      if (Math.abs(d) > 5e-4) camMoving = true
      L[a] = Math.abs(d) > 5e-4 ? L[a] + d * kl : shiftWant[a]
    }
    const shift = L
    // (setViewOffset also sets the camera's aspect from fullWidth/fullHeight, so pass the real canvas size)
    if (shift.x || shift.y) cam.setViewOffset(size.width, size.height, shift.x * size.width, shift.y * size.height, size.width, size.height)
    else if (cam.view?.enabled) {
      cam.clearViewOffset()
      cam.aspect = size.width / size.height
      cam.updateProjectionMatrix()
    }
    rig.filmMat.uniforms.uCam.value.copy(state.camera.position)

    // demand rendering: ask for another frame only while something is still moving
    if (capture) return
    const busy = amb > 0 || camMoving || S.u !== target || frames.fxBusy || frames.productBusy || storm.dMat.opacity !== dustTarget
    if (busy) {
      idle.current = false
      state.invalidate()
    } else if (!idle.current) {
      idle.current = true
      frames.onIdle?.()
    }
  })

  return (
    <>
      <hemisphereLight args={[0x8fa3d9, 0x05070f, 0.5 * Math.PI]} />
      <directionalLight
        ref={keyLight}
        position={[5, 8, 4]}
        intensity={2.2 * Math.PI}
        castShadow
        shadow-mapSize={isTouch ? [512, 512] : [1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-6, 3, -5]} intensity={1.2 * Math.PI} color={0xf2c14e} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[14, 64]} />
        {/* rougher, with weaker reflections than the prototype (0.35 rough): the studio's light panels
            mirrored in the floor clipped to pure white; the car's paint should be the brightest thing */}
        <meshStandardMaterial color={0x0c1430} roughness={0.62} metalness={0.2} envMapIntensity={0.45} />
      </mesh>
      <primitive object={rig.car} />
      <FilmRoll car={rig.car} carTop={rig.box.max.y} isTouch={isTouch} />
      <primitive object={storm.world} />
      {!capture && (
        <PageFx car={rig.car} paint={rig.paint} glass={rig.glass} box={rig.box} reduced={reduced} isTouch={isTouch} />
      )}
      {!capture && (
        <LayerXRay anchor={rig.bonnet} reduced={reduced} />
      )}
      {!capture && (
        <WindowRays anchor={rig.sideGlass} reduced={reduced} />
      )}
    </>
  )
}
