import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { INSTALL, easeInOut, phase, smooth } from './stages'
import { scrollStory } from './store'
import { frames } from './frames'

/** Cut piece size: a little longer and wider than the car (4.6 m long, ~1.8 m wide), so it wraps the edges. */
const L = 4.9
const W = 2.1
const SX = 48
const SZ = 20
/** The roll sits ahead of the car's nose; the blade cuts the sheet at X_CUT. */
const X_CUT = 2.9
const GAP = 0.55
const ROLL_X = X_CUT + GAP
const R = 0.3
const ROLL_LEN = 2.4
/** Height of the sheet above the roof while it unrolls. */
const LIFT = 0.95
/** Raw TPU pellets that condense into the roll (screen 2's first beat). */
const PELLETS = 260
const PELLETS_TOUCH = 140
/** Heightmap resolution (rendered once from above, then sampled bilinearly). */
const HX = 64
const HZ = 28

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _zero = new THREE.Matrix4().makeScale(0, 0, 0)

function gridTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(214,228,250,0.55)'
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(255,255,255,0.95)'
  g.lineWidth = 2
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i, 256)
    g.moveTo(0, i)
    g.lineTo(256, i)
    g.stroke()
  }
  g.strokeStyle = 'rgba(255,255,255,0.45)'
  g.lineWidth = 1
  for (let i = 32; i < 256; i += 64) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i, 256)
    g.moveTo(0, i)
    g.lineTo(256, i)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.25, 'rgba(255,214,120,0.85)')
  r.addColorStop(1, 'rgba(242,193,78,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

type Props = {
  /** the car, rendered once from above for the drape heightmap */
  car: THREE.Object3D
  /** top of the car body (world y) */
  carTop: number
  /** touch device: no clearcoat on the film materials */
  isTouch: boolean
}

/**
 * Screen 2, "Cut from the roll": a giant roll of film drops in ahead of the car and unrolls a sheet over it,
 * a glowing blade cuts the sheet free, the roll leaves, and the cut piece slides over the car and settles
 * onto the body's real shape (a heightmap rendered from above). HeroScene then runs the film shader's gold sweep to seal it.
 * Every pose is a pure function of the scroll position.
 */
export function FilmRoll({ car, carTop, isTouch }: Props) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    gl.localClippingEnabled = true
  }, [gl])

  const B = useMemo(() => {
    const sheetY = carTop + LIFT
    const group = new THREE.Group()
    group.visible = false

    const tex = gridTexture()
    const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), X_CUT)
    const filmMat = (repeatX: number) => {
      const t = tex.clone()
      t.needsUpdate = true
      t.repeat.set(repeatX, W / 0.7)
      return new THREE.MeshPhysicalMaterial({
        color: '#dceaff',
        map: t,
        transparent: true,
        opacity: 0.62,
        roughness: 0.12,
        clearcoat: isTouch ? 0 : 1,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    }

    // the piece that gets cut and laid on the car (vertices rewritten every frame)
    const pieceGeo = new THREE.PlaneGeometry(L, W, SX, SZ)
    pieceGeo.rotateX(-Math.PI / 2)
    const base = Float32Array.from(pieceGeo.attributes.position.array)
    const pieceMat = filmMat(L / 0.7)
    pieceMat.clippingPlanes = [clip]
    const piece = new THREE.Mesh(pieceGeo, pieceMat)
    piece.frustumCulled = false
    piece.renderOrder = 8

    // the stretch of sheet between the roll and the blade
    const stubGeo = new THREE.PlaneGeometry(GAP, W)
    stubGeo.rotateX(-Math.PI / 2)
    const stubMat = filmMat(GAP / 0.7)
    const stub = new THREE.Mesh(stubGeo, stubMat)
    stub.position.set(X_CUT + GAP / 2, 0, 0)
    stub.renderOrder = 8

    // the roll: wound film, cardboard core, mustard label bands
    const roll = new THREE.Group()
    const wound = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, ROLL_LEN, 56, 1).rotateX(Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: '#c9dcfb', roughness: 0.18, clearcoat: isTouch ? 0 : 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.92 }),
    )
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, ROLL_LEN + 0.16, 24).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#9a7a52', roughness: 0.9, transparent: true }),
    )
    const bandMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.5, transparent: true })
    const bands = [-1, 1].map((sgn) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 56, 1, true).rotateX(Math.PI / 2), bandMat)
      b.position.z = sgn * (ROLL_LEN / 2 - 0.16)
      return b
    })
    // a seam line so the spin reads
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, ROLL_LEN * 0.98), bandMat)
    const spin = new THREE.Group()
    spin.add(wound, ...bands, seam)
    roll.add(spin, core)

    // blade: a glowing line that runs across the sheet, with a bright tip
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.006, 1),
      new THREE.MeshBasicMaterial({ color: '#ffd36b', toneMapped: false, transparent: true }),
    )
    const tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffd36b', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }))
    tip.scale.setScalar(0.45)

    // the parts that leave with the roll after the cut
    const feed = new THREE.Group()
    feed.add(roll, stub)

    // raw TPU pellets: clear lentils that stream in from ahead of the car and condense into the roll
    const np = isTouch ? PELLETS_TOUCH : PELLETS
    const pellets = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8).scale(1, 0.6, 1),
      // clear, glassy look without a transmission pass: low opacity, sharp reflections of the studio panels
      new THREE.MeshStandardMaterial({ color: '#cfdcf0', roughness: 0.04, metalness: 0.1, envMapIntensity: 2.2, transparent: true, opacity: 0.62, depthWrite: false }),
      np,
    )
    pellets.frustumCulled = false
    const rand = THREE.MathUtils.randFloat
    const rollCentre = new THREE.Vector3(ROLL_X, sheetY + R, 0)
    const pel = Array.from({ length: np }, (_, i) => {
      const a = rand(0, Math.PI * 2)
      return {
        start: new THREE.Vector3(rand(6.5, 11), rand(1.2, 5), rand(-3.5, 3.5)),
        // a point on the finished roll's surface
        end: rollCentre.clone().add(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, rand(-ROLL_LEN / 2, ROLL_LEN / 2) * 0.96)),
        delay: (i / np) * 0.42 + rand(0, 0.08),
        size: rand(0.03, 0.05),
        swirl: rand(0.5, 1.3),
        phase: rand(0, Math.PI * 2),
        spin: new THREE.Vector3(rand(2, 8), rand(2, 8), rand(2, 8)),
      }
    })
    group.add(piece, feed, line, tip, pellets)

    return { group, sheetY, piece, pieceGeo, pieceMat, base, clip, stub, stubMat, feed, roll, spin, wound, core, bands, bandMat, seam, line, tip, pellets, pel, hmap: null as Float32Array | null, key: '', warm: false }
  }, [carTop, isTouch])

  /**
   * Car surface height over the piece's final footprint (centred on the car): one orthographic render
   * of the car from above into a tiny target, writing world height into the colour, read back once.
   */
  const heights = () => {
    if (B.hmap) return B.hmap
    const rt = new THREE.WebGLRenderTarget(HX, HZ)
    const cam = new THREE.OrthographicCamera(-L / 2, L / 2, W / 2, -W / 2, 0.1, 20)
    cam.position.set(0, 10, 0)
    cam.up.set(0, 0, -1)
    cam.lookAt(0, 0, 0)
    const tmp = new THREE.Scene()
    tmp.overrideMaterial = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: 'varying float vY;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',
      // 16-bit height (0..4 m) in red + green
      fragmentShader: 'varying float vY;void main(){float v=clamp(vY/4.,0.,.9999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);}',
    })
    const parent = car.parent
    // measure the car parked in the middle, even if the page loaded mid-drive (screen 1)
    const carX = car.position.x
    car.position.x = 0
    tmp.add(car)
    const prev = gl.getRenderTarget()
    const prevColor = gl.getClearColor(new THREE.Color())
    const prevAlpha = gl.getClearAlpha()
    gl.setRenderTarget(rt)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.render(tmp, cam)
    const px = new Uint8Array(HX * HZ * 4)
    gl.readRenderTargetPixels(rt, 0, 0, HX, HZ, px)
    gl.setRenderTarget(prev)
    gl.setClearColor(prevColor, prevAlpha)
    parent?.add(car)
    car.position.x = carX
    rt.dispose()
    ;(tmp.overrideMaterial as THREE.ShaderMaterial).dispose()

    const raw = new Float32Array(HX * HZ)
    for (let row = 0; row < HZ; row++)
      for (let i = 0; i < HX; i++) {
        const k = (row * HX + i) * 4
        const y = ((px[k] + px[k + 1] / 255) / 255) * 4
        // image row 0 is +z (camera "up" is -z); store with j running from -z to +z
        raw[(HZ - 1 - row) * HX + i] = px[k + 3] > 0 && y > 0.08 ? y : 0.42
      }
    // soften gaps (mirrors, shut lines) but never sink below the body
    let h = raw
    for (let pass = 0; pass < 3; pass++) {
      const n = new Float32Array(h.length)
      for (let j = 0; j < HZ; j++)
        for (let i = 0; i < HX; i++) {
          let sum = 0
          let c = 0
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              const ii = i + di
              const jj = j + dj
              if (ii < 0 || jj < 0 || ii >= HX || jj >= HZ) continue
              sum += h[jj * HX + ii]
              c++
            }
          n[j * HX + i] = Math.max(sum / c, raw[j * HX + i])
        }
      h = n
    }
    B.hmap = h
    return h
  }

  const sample = (h: Float32Array, x: number, z: number) => {
    const fx = THREE.MathUtils.clamp(((x + L / 2) / L) * (HX - 1), 0, HX - 1)
    const fz = THREE.MathUtils.clamp(((z + W / 2) / W) * (HZ - 1), 0, HZ - 1)
    const i = Math.min(HX - 2, Math.floor(fx))
    const j = Math.min(HZ - 2, Math.floor(fz))
    const tx = fx - i
    const tz = fz - j
    const a = h[j * HX + i] * (1 - tx) + h[j * HX + i + 1] * tx
    const b = h[(j + 1) * HX + i] * (1 - tx) + h[(j + 1) * HX + i + 1] * tx
    return a * (1 - tz) + b * tz
  }

  useFrame((state) => {
    // first frame: compile the roll's shaders and render the heightmap now, not mid-scroll
    if (!B.warm) {
      B.warm = true
      B.group.visible = true
      gl.compile(B.group, state.camera, scene)
      heights()
    }
    const u = scrollStory.u
    const q = u - 1
    const on = q > 0 && q < 1
    B.group.visible = on
    if (!on) return
    const now = frames.t

    const form = phase(q, INSTALL.form)
    // the roll grows out of the arriving pellets over the second half of the beat
    const grow = smooth(phase(form, [0.45, 1]))
    const unroll = easeInOut(phase(q, INSTALL.unroll))
    const cut = easeInOut(phase(q, INSTALL.cut))
    const rollOut = easeInOut(phase(q, INSTALL.rollOut))
    const slide = easeInOut(phase(q, INSTALL.slide))
    const drape = phase(q, INSTALL.drape)
    const seal = phase(q, INSTALL.seal)

    // pellets: fade in where they start, swirl towards the roll, shrink into it as they arrive
    B.pellets.visible = form > 0 && form < 1
    if (B.pellets.visible) {
      B.pel.forEach((p, i) => {
        const t = THREE.MathUtils.clamp((form - p.delay) / 0.5, 0, 1)
        const s = p.size * smooth(Math.min(1, t * 5)) * (1 - smooth(phase(t, [0.8, 1])))
        if (s <= 0) return B.pellets.setMatrixAt(i, _zero)
        const e = easeInOut(t)
        const arc = Math.sin(Math.PI * t) * p.swirl
        _p.lerpVectors(p.start, p.end, e)
        _p.x += Math.cos(t * 5 + p.phase) * arc * 0.6
        _p.y += Math.sin(t * 5 + p.phase) * arc * 0.5 + arc * 0.4
        _e.set(p.spin.x * t, p.spin.y * t, p.spin.z * t)
        _q.setFromEuler(_e)
        _s.setScalar(s)
        B.pellets.setMatrixAt(i, _m.compose(_p, _q, _s))
      })
      B.pellets.instanceMatrix.needsUpdate = true
    }

    // roll: grows out of the pellets, spins as it pays out film, leaves after the cut
    const shown = L * unroll
    const radius = R * Math.sqrt(1 - 0.45 * unroll)
    B.feed.position.set(rollOut * 2.6, B.sheetY + rollOut * 1.6, 0)
    B.roll.position.set(ROLL_X, radius, 0)
    B.roll.scale.setScalar(Math.max(0.001, grow))
    B.wound.scale.set(radius, radius, 1)
    B.bands.forEach((b) => b.scale.set(radius + 0.004, radius + 0.004, 1))
    B.seam.position.set(0, radius, 0)
    B.spin.rotation.z = -shown / R
    const rollAlpha = Math.min(1, grow * 3) * (1 - rollOut)
    ;(B.wound.material as THREE.MeshPhysicalMaterial).opacity = 0.92 * rollAlpha
    ;(B.core.material as THREE.MeshStandardMaterial).opacity = rollAlpha
    B.bandMat.opacity = rollAlpha
    B.feed.visible = rollAlpha > 0.005
    B.stub.visible = unroll > 0.001
    B.stubMat.opacity = 0.62 * rollAlpha

    // blade
    const cutting = cut > 0 && rollOut < 1
    B.line.visible = B.tip.visible = cutting
    if (cutting) {
      const len = W * cut
      B.line.scale.z = Math.max(0.001, len)
      B.line.position.set(X_CUT, B.sheetY + 0.006, -W / 2 + len / 2)
      ;(B.line.material as THREE.MeshBasicMaterial).opacity = 1 - rollOut
      B.tip.position.set(X_CUT, B.sheetY + 0.01, -W / 2 + len)
      B.tip.material.opacity = cut < 1 ? 1 : Math.max(0, 1 - rollOut * 3)
      B.tip.scale.setScalar(0.4 + Math.sin(now * 40) * 0.05)
    }

    // piece: pays out from under the roll, slides over the car, then settles onto it from the middle out
    B.piece.visible = unroll > 0.001
    B.pieceMat.clippingPlanes = cut < 1 ? [B.clip] : []
    B.pieceMat.opacity = 0.62 * (1 - smooth(phase(seal, [0.25, 1])))
    const cx = THREE.MathUtils.lerp(X_CUT - shown + L / 2, 0, slide)
    const key = `${cx.toFixed(4)}|${drape.toFixed(4)}|${drape < 1 ? (now * 30) | 0 : 0}`
    if (key === B.key) return
    B.key = key
    const h = drape > 0 ? heights() : null
    const pos = B.pieceGeo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    for (let v = 0; v < pos.count; v++) {
      const x = B.base[v * 3]
      const z = B.base[v * 3 + 2]
      // settle outwards from the centre line
      const r = Math.min(1, Math.hypot(x / (L / 2), z / (W / 2) * 0.6))
      const d = h ? smooth(THREE.MathUtils.clamp(drape * 1.7 - r * 0.7, 0, 1)) : 0
      const flutter = (1 - d) * 0.025 * Math.sin(x * 2.4 + now * 2.2) * (1 - Math.abs(z) / W)
      const yFlat = B.sheetY + flutter
      const yCar = h ? sample(h, x, z) + 0.035 : yFlat
      arr[v * 3] = cx + x
      arr[v * 3 + 1] = THREE.MathUtils.lerp(yFlat, yCar, d)
      arr[v * 3 + 2] = z
    }
    pos.needsUpdate = true
    B.pieceGeo.computeVertexNormals()
  })

  return <primitive object={B.group} />
}
