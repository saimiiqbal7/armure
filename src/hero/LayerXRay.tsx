import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { filmById, LAYER_KEYS, LAYER_NAMES, type PpfLayerKey } from '../data/films'
import { createFilmMaterial } from './filmMaterial'
import { frames } from './frames'
import { page } from './store'
import { phase, smooth } from './stages'

/** Patch of film that lifts off the bonnet (metres, along the car / across it). */
const PATCH_X = 0.5
const PATCH_Z = 0.5
/** One exaggeration for every layer and product, so slabs compare: metres per micron. */
const M_PER_UM = 0.0005
/** Gap between separated slabs. */
const GAP = 0.045
/** How far the lifted corner tilts up (radians) and the stack rises off the paint. */
const TILT = 0.32
const RISE = 0.03

/** Bottom to top: the liner is under the adhesive until it is peeled off. */
const STACK: PpfLayerKey[] = ['liner', 'adhesive', 'tpu', 'topcoat']

type Props = {
  /** bonnet front edge: a point on the paint and its normal */
  anchor: { p: THREE.Vector3; n: THREE.Vector3 }
  reduced: boolean
}

const _right = new THREE.Vector3()
const _w = new THREE.Vector3()

/**
 * Products section, paint protection films: a corner of the film lifts off the bonnet and separates into its
 * four layers (topcoat, TPU base, adhesive, liner), each as thick as its microns (same scale for every film).
 * Late in each product row the liner peels off and falls away (it is discarded at install); it comes back for
 * the next film. Switching films eases every slab to the new thickness, and the labels count with it.
 */
export function LayerXRay({ anchor, reduced }: Props) {
  const rig = useMemo(() => {
    // frame on the bonnet: y = surface normal, x = towards the nose
    const up = anchor.n.clone().normalize()
    const fwd = new THREE.Vector3(1, 0, 0).addScaledVector(up, -up.x).normalize()
    const side = new THREE.Vector3().crossVectors(fwd, up).normalize()
    const root = new THREE.Group()
    root.matrixAutoUpdate = false
    root.matrix.makeBasis(fwd, up, side).setPosition(anchor.p.clone().addScaledVector(up, 0.003))
    root.matrixWorldNeedsUpdate = true

    // hinge at the back-right corner; the front-left corner (towards the camera) lifts
    const pivot = new THREE.Vector3(-PATCH_X / 2, 0, PATCH_Z / 2)
    const toCorner = new THREE.Vector3(PATCH_X, 0, -PATCH_Z).normalize()
    const axis = new THREE.Vector3().crossVectors(toCorner, new THREE.Vector3(0, 1, 0)).normalize()
    const hinge = new THREE.Group()
    hinge.position.copy(pivot)
    const stack = new THREE.Group()
    stack.position.copy(pivot).negate()
    hinge.add(stack)
    root.add(hinge)

    // materials: the hero film shader for topcoat and TPU, milky adhesive, paper liner
    const film = () => {
      const { material } = createFilmMaterial()
      material.uniforms.uP.value = 1
      material.uniforms.uFront.value = 100
      material.uniforms.uBack.value = -100
      material.uniforms.uInf.value = 0
      material.side = THREE.DoubleSide
      return material
    }
    const mats: Record<PpfLayerKey, THREE.Material> = {
      topcoat: film(),
      tpu: film(),
      adhesive: new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.55, transparent: true, opacity: 0.5, depthWrite: false }),
      liner: new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: 1, metalness: 0, transparent: true, opacity: 1 }),
    }
    const box = new THREE.BoxGeometry(1, 1, 1)
    // the film shader is very transparent; light edges make the clear layers' thickness read
    const edges = new THREE.EdgesGeometry(box)
    const edgeMat = new THREE.LineBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.85, toneMapped: false })
    const slabs = {} as Record<PpfLayerKey, THREE.Mesh>
    for (const k of STACK) {
      const m = new THREE.Mesh(box, mats[k])
      m.renderOrder = 9
      if (k === 'topcoat' || k === 'tpu') m.add(new THREE.LineSegments(edges, edgeMat))
      slabs[k] = m
      stack.add(m)
    }
    return { root, hinge, stack, slabs, mats, axis, edgeMat }
  }, [anchor])

  const st = useRef({ w: 0, peel: 0, cur: { topcoat: 0, tpu: 0, adhesive: 0, liner: 0 } as Record<PpfLayerKey, number> })
  const labelAnchors = useRef<Record<string, THREE.Group | null>>({})
  const labelBoxes = useRef<Record<string, HTMLDivElement | null>>({})
  const labelValues = useRef<Record<string, HTMLSpanElement | null>>({})
  const lastShown = useRef<Record<string, string>>({})

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const S = st.current
    const film = page.scene === 'products' && page.product ? filmById(page.product) : undefined
    const ppf = film?.category === 'ppf' ? film : undefined
    let busy = false
    const ease = (cur: number, tgt: number, rate: number, eps: number) => {
      if (reduced) return tgt
      if (Math.abs(tgt - cur) < eps) return tgt
      busy = true
      return cur + (tgt - cur) * (1 - Math.exp(-dt * rate))
    }

    S.w = ease(S.w, ppf ? 1 : 0, 3, 1e-3)
    rig.root.visible = S.w > 0.002
    // fully closed: start the next opening from zero, so the labels count up from 0
    if (S.w <= 0.002) for (const k of LAYER_KEYS) S.cur[k] = 0
    if (ppf) for (const k of LAYER_KEYS) S.cur[k] = ease(S.cur[k], ppf.layers[k], 4, 0.05)
    // the liner comes off late in each product row
    S.peel = ease(S.peel, ppf ? smooth(phase(page.productP, [0.58, 0.86])) : 0, 4, 1e-3)
    frames.productBusy = busy

    if (!rig.root.visible) return
    const lift = smooth(S.w)
    const sep = smooth(phase(S.w, [0.35, 1]))
    rig.hinge.quaternion.setFromAxisAngle(rig.axis, TILT * lift)
    rig.stack.position.y = RISE * lift

    // stack the slabs bottom-up with their eased thicknesses and the separation gap
    let y = 0
    for (const k of STACK) {
      const t = Math.max(0.0004, S.cur[k] * M_PER_UM)
      const m = rig.slabs[k]
      m.scale.set(PATCH_X, t, PATCH_Z)
      m.position.set(0, y + t / 2, 0)
      m.rotation.set(0, 0, 0)
      y += t + GAP * sep
    }
    // liner: peels from the front edge, drops and falls away out of frame
    const pe = S.peel
    if (pe > 0) {
      const L = rig.slabs.liner
      L.position.y -= pe * pe * 1.6
      L.position.x -= pe * 0.25
      L.rotation.z = -pe * 0.9
      L.rotation.x = pe * 0.5
    }
    ;(rig.mats.liner as THREE.MeshStandardMaterial).opacity = 1 - phase(pe, [0.7, 1])
    rig.slabs.liner.visible = pe < 0.999

    for (const k of ['topcoat', 'tpu'] as const) {
      const u = (rig.mats[k] as THREE.ShaderMaterial).uniforms
      u.uCam.value.copy(state.camera.position)
      u.uT.value = frames.t
    }
    ;(rig.mats.adhesive as THREE.MeshStandardMaterial).opacity = 0.5 * S.w
    rig.edgeMat.opacity = 0.85 * S.w

    // labels: beside each slab on the camera's right
    rig.root.updateMatrixWorld(true)
    _right.setFromMatrixColumn(state.camera.matrixWorld, 0).normalize()
    for (const k of STACK) {
      const g = labelAnchors.current[k]
      if (!g) continue
      rig.slabs[k].getWorldPosition(_w)
      g.position.copy(_w).addScaledVector(_right, PATCH_X * 0.62)
      const box = labelBoxes.current[k]
      if (box) box.style.opacity = String(S.w * (k === 'liner' ? 1 - phase(pe, [0, 0.35]) : 1) * sep)
      const val = labelValues.current[k]
      const target = ppf?.layers[k] ?? S.cur[k]
      const text = `${target % 1 ? S.cur[k].toFixed(1) : Math.round(S.cur[k])} µm`
      if (val && lastShown.current[k] !== text) {
        val.textContent = text
        lastShown.current[k] = text
      }
    }
    const cap = labelAnchors.current.caption
    if (cap) {
      cap.position.copy(rig.stack.getWorldPosition(_w)).addScaledVector(_right, PATCH_X * 0.62)
      cap.position.y -= 0.05
      const box = labelBoxes.current.caption
      if (box) box.style.opacity = String(S.w * sep * 0.9)
    }
  })

  return (
    <>
      <primitive object={rig.root} />
      {[...STACK, 'caption'].map((k) => (
        <group
          key={k}
          ref={(g) => {
            labelAnchors.current[k] = g
          }}
        >
          <Html zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
            <div
              aria-hidden="true"
              className={k === 'caption' ? 'xray-caption' : 'xray-label'}
              ref={(el) => {
                labelBoxes.current[k] = el
              }}
              style={{ opacity: 0 }}
            >
              {k === 'caption' ? (
                'Layers magnified, to scale with each other'
              ) : (
                <>
                  <span className="xray-label__name">{LAYER_NAMES[k as PpfLayerKey]}</span>
                  <span
                    className="xray-label__value"
                    ref={(el) => {
                      labelValues.current[k] = el
                    }}
                  >
                    0 µm
                  </span>
                </>
              )}
            </div>
          </Html>
        </group>
      ))}
    </>
  )
}
