import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { createFilmMaterial, MAXH } from './filmMaterial'
import { CHAPTERS, DEFAULT_CHIPS, STORY, chapterEnd, layersActive } from './stages'
import { heroStore, playAnchor, progressBar, storyClock } from './store'
import { CarLayers } from './CarLayers'

export const CAR_URL = '/car.glb'

/** Paint meshes are detected by material name (prototype rule). */
const PAINT_RE = /paint|main_color|carbody/i

type Target = { p: THREE.Vector3; n: THREE.Vector3 }
type Rock = {
  m: THREE.Mesh
  start: THREE.Vector3
  tg: Target
  born: number
  dur: number
  vel: THREE.Vector3 | null
  spin: THREE.Vector3
}

type Props = {
  /** prefers-reduced-motion: no auto-rotate, no storm, jump to the result. */
  reduced: boolean
  /** Fixed-frame render for the poster/OG script: no motion, result state. */
  capture?: boolean
}

const rand = THREE.MathUtils.randFloat

/** Chapters that swing the camera to the front 3/4 view (auto-rotate paused). */
const FRONT_CHAPTERS = new Set([2, 4, 6])
/** Payoff chapters ("Chipped." / "Not a mark.") also move a little closer. */
const PAYOFF_CHAPTERS = new Set([2, 6])
const FRONT_AZIMUTH = Math.atan2(6.5, 6.2) // the prototype's opening camera angle
const PAYOFF_DISTANCE = 6.6 // landscape only; portrait keeps the base distance so the car stays in frame
/** Chapters that open an act ease back to the prototype's opening distance. */
const RESET_CHAPTERS = new Set([0, 3, 5])
/** The layers chapter pulls back so the whole exploded stack fits. */
const LAYERS_CHAPTER = 4
const LAYERS_DISTANCE = 12
/** Camera polar angle (from vertical) for the layers chapter; the opening view is ~1.36. */
const LAYERS_POLAR = 1.02
const BASE_POLAR = Math.atan2(Math.hypot(6.5, 6.2), 2.6 - 0.6)
const POLAR_RESET_CHAPTERS = new Set([0, 3, 5])
const BASE_DISTANCE = Math.hypot(6.5, 2.6 - 0.6, 6.2)
const _off = new THREE.Vector3()

/**
 * Port of reference/index.html: studio, car + film, rocks, dust, chips and the 21 s loop.
 * Most of it stays imperative, mirroring the prototype line by line.
 */
export function HeroScene({ reduced, capture }: Props) {
  const { gl, scene, camera, size } = useThree()
  const controls = useRef<OrbitControlsImpl>(null)
  const gltf = useGLTF(CAR_URL)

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
    const paint = new THREE.MeshPhysicalMaterial({ color: 0x1b3ccf, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 })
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

    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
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
    return { car, filmMat, hitArr, films, paintMeshes, targets, box, paint }
  }, [gltf])

  // ---- rocks, dust, chips ---------------------------------------------------
  const fx = useMemo(() => {
    const rockGeo = new THREE.IcosahedronGeometry(1, 0)
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5b5650, roughness: 0.95, flatShading: true })
    const DUST = 1400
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
    const dMat = new THREE.PointsMaterial({ color: 0xb9ab92, size: 0.025, transparent: true, opacity: 0, depthWrite: false })
    const dust = new THREE.Points(dGeo, dMat)
    dust.frustumCulled = false
    const chipGeo = new THREE.CircleGeometry(1, 6)
    const chipMat = new THREE.MeshBasicMaterial({ color: 0xd9d6cf, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, transparent: true })
    const group = new THREE.Group()
    group.add(dust)
    return { rockGeo, rockMat, DUST, dGeo, dPos, dSpd, dMat, chipGeo, chipMat, group, rocks: [] as Rock[], pool: [] as THREE.Mesh[], chips: [] as THREE.Mesh[] }
  }, [])

  // ---- loop state -----------------------------------------------------------
  const L = useRef({ now: 0, t0: 0, hitCount: 0, lastSpawn: 0, hitSlot: 0, chapter: -1, act: 1, needsReset: true, viewShift: 0, playing: false })

  const clearChips = () => {
    fx.chips.forEach((c) => fx.group.remove(c))
    fx.chips.length = 0
    fx.chipMat.opacity = 1
  }

  const reset = (now: number) => {
    const l = L.current
    l.t0 = now
    l.hitCount = 0
    l.lastSpawn = 0
    l.chapter = -1
    l.act = 1
    fx.rocks.forEach((r) => {
      r.m.visible = false
      fx.pool.push(r.m)
    })
    fx.rocks.length = 0
    clearChips()
    rig.hitArr.forEach((h) => h.set(0, -99, 0, -99))
    heroStore.set({ hits: 0, chips: 0, chipsWithout: 0 })
    // Reduced motion / capture: jump straight to the end of the story.
    if (reduced || capture) {
      l.t0 = now - (STORY.loop - 1)
      l.act = 2
      l.hitCount = DEFAULT_CHIPS
      heroStore.set({ chipsWithout: DEFAULT_CHIPS })
    }
  }

  const addChip = (tg: Target) => {
    const c = new THREE.Mesh(fx.chipGeo, fx.chipMat)
    c.scale.setScalar(rand(0.018, 0.04))
    c.position.copy(tg.p).addScaledVector(tg.n, 0.004)
    c.lookAt(tg.p.clone().add(tg.n))
    c.rotation.z = Math.random() * 6
    fx.group.add(c)
    fx.chips.push(c)
  }

  const spawnRock = (t: number) => {
    if (!rig.targets.length) return
    const tg = rig.targets[(Math.random() * rig.targets.length) | 0]
    const m = fx.pool.pop() ?? new THREE.Mesh(fx.rockGeo, fx.rockMat)
    if (!m.parent) {
      m.castShadow = true
      fx.group.add(m)
    }
    m.visible = true
    m.scale.setScalar(rand(0.04, 0.09))
    const dir = new THREE.Vector3(1, rand(0.15, 0.55), rand(-0.35, 0.35)).normalize()
    const start = tg.p.clone().addScaledVector(dir, 9)
    m.position.copy(start)
    fx.rocks.push({ m, start, tg, born: t, dur: rand(0.45, 0.7), vel: null, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(10) })
  }

  // OrbitControls sets touch-action: none, which blocks page scrolling on phones (the hero fills the screen).
  // pan-y gives vertical swipes back to the page; horizontal drags still turn the car.
  useEffect(() => {
    const el = controls.current?.domElement as HTMLElement | undefined
    if (el) el.style.touchAction = 'pan-y'
  })

  useEffect(() => {
    heroStore.set({ ready: true })
    L.current.needsReset = true
    return () => heroStore.set({ ready: false })
  }, [])

  useFrame((state, delta) => {
    const l = L.current
    const dt = Math.min(delta, 0.05)
    if (!capture) l.now += dt
    const now = l.now
    if (l.needsReset) {
      l.needsReset = false
      reset(now)
    }
    // Play button: the story waits at t = 0 until played, restarts on each play, and holds the result at the end.
    const story = !reduced && !capture
    if (story) {
      const playing = heroStore.get().playback === 'playing'
      if (playing && !l.playing) reset(now)
      l.playing = playing
      if (heroStore.get().playback === 'idle') l.t0 = now
      else if (now - l.t0 > STORY.loop) {
        l.t0 = now - STORY.loop
        if (playing) heroStore.set({ playback: 'done' })
      }
    }
    const t = now - l.t0

    // Act 2 begins: remember act 1's damage, fade the chips away, restart the hit counter.
    if (l.act === 1 && t >= STORY.act2) {
      l.act = 2
      heroStore.set({ chipsWithout: fx.chips.length })
      l.hitCount = 0
    }
    if (l.act === 2 && fx.chips.length) {
      fx.chipMat.opacity = Math.max(0, 1 - (t - STORY.act2) / 0.6)
      if (fx.chipMat.opacity === 0) clearChips()
    }
    const withFilm = l.act === 2

    // chapter captions
    let s = 0
    CHAPTERS.forEach((c, i) => {
      if (t >= c.start) s = i
    })
    if (s !== l.chapter) {
      l.chapter = s
      heroStore.set({ chapter: s })
    }
    const bar = progressBar.el
    if (bar) {
      CHAPTERS.forEach((c, i) => {
        const v = THREE.MathUtils.clamp((t - c.start) / (chapterEnd(i) - c.start), 0, 1)
        bar.style.setProperty(`--p${i}`, v.toFixed(3))
      })
    }

    // film install (act 2)
    const p = withFilm ? THREE.MathUtils.clamp((t - STORY.install[0]) / STORY.install[1], 0, 1) : 0
    rig.filmMat.uniforms.uP.value = p * p * (3 - 2 * p)
    rig.filmMat.uniforms.uT.value = now
    // during the layers chapter the film is shown lifted off as car-shaped shells (CarLayers)
    const shells = !reduced && !capture && layersActive(t - STORY.layers)
    rig.films.forEach((m) => (m.visible = withFilm && p > 0 && !shells))

    // storm (one per act)
    const inStorm = (w: readonly [number, number]) => t > w[0] && t < w[1]
    const storm = !reduced && !capture && (inStorm(STORY.storm1) || inStorm(STORY.storm2))
    if (storm && now - l.lastSpawn > 0.16) {
      l.lastSpawn = now
      spawnRock(now)
      if (Math.random() < 0.5) spawnRock(now)
    }
    fx.dMat.opacity = THREE.MathUtils.lerp(fx.dMat.opacity, storm ? 0.75 : 0, 0.05)
    if (fx.dMat.opacity > 0.01) {
      const dPos = fx.dPos
      for (let i = 0; i < fx.DUST; i++) {
        dPos[i * 3] -= fx.dSpd[i] * dt
        dPos[i * 3 + 1] += Math.sin(now * 3 + i) * 0.002
        if (dPos[i * 3] < -5) dPos[i * 3] = 14
      }
      fx.dGeo.attributes.position.needsUpdate = true
    }

    // rocks
    for (let i = fx.rocks.length - 1; i >= 0; i--) {
      const r = fx.rocks[i]
      r.m.rotation.x += r.spin.x * dt
      r.m.rotation.y += r.spin.y * dt
      if (!r.vel) {
        const k = (now - r.born) / r.dur
        if (k < 1) r.m.position.lerpVectors(r.start, r.tg.p, k)
        else {
          r.m.position.copy(r.tg.p)
          const inc = r.tg.p.clone().sub(r.start).normalize().multiplyScalar(14)
          r.vel = inc.reflect(r.tg.n).multiplyScalar(0.35).add(new THREE.Vector3(0, 2, 0))
          l.hitCount++
          if (withFilm) {
            rig.hitArr[l.hitSlot].set(r.tg.p.x, r.tg.p.y, r.tg.p.z, now)
            l.hitSlot = (l.hitSlot + 1) % MAXH
          } else addChip(r.tg)
        }
      } else {
        r.vel.y -= 9.8 * dt
        r.m.position.addScaledVector(r.vel, dt)
        if (r.m.position.y < 0.05) {
          r.m.position.y = 0.05
          r.vel.y *= -0.3
          r.vel.x *= 0.6
          r.vel.z *= 0.6
        }
        if (now - r.born > 4) {
          r.m.visible = false
          fx.pool.push(r.m)
          fx.rocks.splice(i, 1)
        }
      }
    }
    heroStore.set({ hits: l.hitCount, chips: withFilm ? 0 : fx.chips.length })
    // Story camera: ease to the front for the payoff chapters, otherwise free auto-rotate.
    const c = controls.current
    if (c && !reduced && !capture) {
      const front = FRONT_CHAPTERS.has(l.chapter)
      c.autoRotate = !front
      const k = 1 - Math.exp(-dt * 1.6)
      let dist: number | null = null
      if (front) {
        const az = c.getAzimuthalAngle()
        const diff = Math.atan2(Math.sin(FRONT_AZIMUTH - az), Math.cos(FRONT_AZIMUTH - az))
        c.setAzimuthalAngle(az + diff * k)
      }
      // layers chapter: look down from higher so the sheets show their surfaces, not just their edges
      // ...and settle back to the opening height when the next storm (or a new act / loop) starts
      const polTarget = l.chapter === LAYERS_CHAPTER ? LAYERS_POLAR : POLAR_RESET_CHAPTERS.has(l.chapter) ? BASE_POLAR : null
      if (polTarget !== null) {
        const pol = c.getPolarAngle()
        c.setPolarAngle(pol + (polTarget - pol) * k)
      }
      // layers chapter: shift the framing left so the labels have room on the right
      const portrait = size.width < size.height
      const shiftTarget = l.chapter === LAYERS_CHAPTER ? (portrait ? 0.2 : 0.07) : 0
      l.viewShift = THREE.MathUtils.lerp(l.viewShift, shiftTarget, k)
      const cam = c.object as THREE.PerspectiveCamera
      // (landscape also drops the framing a little so the stack clears the header)
      const vShift = portrait ? 0 : -l.viewShift * 0.9
      if (l.viewShift > 0.001) cam.setViewOffset(size.width, size.height, l.viewShift * size.width, vShift * size.height, size.width, size.height)
      else if (cam.view) cam.clearViewOffset()
      if (PAYOFF_CHAPTERS.has(l.chapter)) dist = size.width < size.height ? BASE_DISTANCE : PAYOFF_DISTANCE
      else if (RESET_CHAPTERS.has(l.chapter)) dist = BASE_DISTANCE
      else if (l.chapter === LAYERS_CHAPTER) dist = size.width < size.height ? 11.5 : LAYERS_DISTANCE
      if (dist !== null) {
        _off.copy(c.object.position).sub(c.target)
        _off.setLength(THREE.MathUtils.lerp(_off.length(), dist, k))
        c.object.position.copy(c.target).add(_off)
      }
    }
    // idle: pin the play button to the middle of the car (centre of its bounding box, on screen)
    const pa = playAnchor.el
    if (pa && heroStore.get().playback === 'idle') {
      _off.set(0, rig.box.max.y * 0.45, 0).project(state.camera)
      pa.style.left = `${((_off.x * 0.5 + 0.5) * 100).toFixed(2)}%`
      pa.style.top = `${((-_off.y * 0.5 + 0.5) * 100).toFixed(2)}%`
    }
    storyClock.t = t
    storyClock.chapter = l.chapter
    storyClock.animate = !reduced && !capture
    rig.filmMat.uniforms.uCam.value.copy(state.camera.position)
  })

  return (
    <>
      <OrbitControls
        ref={controls}
        target={[0, 0.6, 0]}
        enableDamping
        enablePan={false}
        // No wheel/pinch zoom: it swallowed page scrolling, and the story drives the distance anyway.
        enableZoom={false}
        minDistance={5}
        maxDistance={13}
        maxPolarAngle={1.45}
        autoRotate={!reduced && !capture}
        autoRotateSpeed={0.5}
      />
      <hemisphereLight args={[0x8fa3d9, 0x05070f, 0.5 * Math.PI]} />
      <directionalLight
        position={[5, 8, 4]}
        intensity={2.2 * Math.PI}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-6, 3, -5]} intensity={1.2 * Math.PI} color={0xf2c14e} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color={0x0c1430} roughness={0.35} metalness={0.2} />
      </mesh>
      <primitive object={rig.car} />
      <CarLayers carTop={rig.box.max.y} paintColor={rig.paint.color} />
      <primitive object={fx.group} />
    </>
  )
}
