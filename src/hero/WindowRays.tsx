import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { filmById } from '../data/films'
import { frames } from './frames'
import { page } from './store'

/** Rays striking the glass; one in PASS_EVERY passes through (≈97% IR rejected reads as "nearly all bounce"). */
const RAYS = 12
const PASS_EVERY = 12
const IN_LEN = 1.5
const OUT_LEN = 0.8
const THROUGH_LEN = 0.7
const WARM = new THREE.Color('#ffb15c')

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.3, 'rgba(255,190,110,0.85)')
  r.addColorStop(1, 'rgba(255,140,40,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

const _up = new THREE.Vector3(0, 1, 0)

/** A thin glowing cylinder from a to b. */
function beam(a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material) {
  const d = b.clone().sub(a)
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6, 1, true), mat)
  m.position.copy(a).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(_up, d.clone().normalize())
  m.scale.y = d.length()
  return m
}

type Props = {
  /** a point on the left side glass */
  anchor: THREE.Vector3
  reduced: boolean
}

/**
 * Products section, Window Film: warm infrared rays hit the side glass from outside. Nearly all reflect away;
 * one in twelve passes through, dimmed. Pulses travel along the rays. Fades in while the Window Film row is in view.
 */
export function WindowRays({ anchor, reduced }: Props) {
  const rig = useMemo(() => {
    const root = new THREE.Group()
    const normal = new THREE.Vector3(0, 0, -1) // left side glass faces -z
    // mostly into the glass, so the reflection (which flips this) reads as a V from the camera's angle
    const dirIn = new THREE.Vector3(0.22, -0.32, 0.92).normalize()
    const dirOut = dirIn.clone().reflect(normal)
    const beamMat = new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    const outMat = beamMat.clone()
    const throughMat = beamMat.clone()
    const pulseMat = new THREE.SpriteMaterial({ map: glowTexture(), color: WARM, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    const rays = Array.from({ length: RAYS }, (_, i) => {
      // spread the hits over the glass
      const hit = anchor.clone().add(new THREE.Vector3(((i % 4) - 1.5) * 0.22, (Math.floor(i / 4) - 1) * 0.09, 0))
      const start = hit.clone().addScaledVector(dirIn, -IN_LEN)
      const passes = i % PASS_EVERY === 5
      const end = passes ? hit.clone().addScaledVector(dirIn, THROUGH_LEN) : hit.clone().addScaledVector(dirOut, OUT_LEN)
      root.add(beam(start, hit, beamMat), beam(hit, end, passes ? throughMat : outMat))
      const pulse = new THREE.Sprite(pulseMat)
      pulse.scale.setScalar(0.09)
      root.add(pulse)
      return { start, hit, end, passes, pulse, offset: i / RAYS }
    })
    root.visible = false
    return { root, rays, beamMat, outMat, throughMat, pulseMat }
  }, [anchor])

  const w = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const film = page.scene === 'products' && page.product ? filmById(page.product) : undefined
    const want = film?.category === 'window' ? 1 : 0
    const prev = w.current
    w.current = reduced || Math.abs(want - prev) < 1e-3 ? want : prev + (want - prev) * (1 - Math.exp(-dt * 3))
    if (w.current !== want) frames.productBusy = true
    const W = w.current
    rig.root.visible = W > 0.002
    if (!rig.root.visible) return

    rig.beamMat.opacity = 0.38 * W
    rig.outMat.opacity = 0.28 * W
    rig.throughMat.opacity = 0.16 * W
    rig.pulseMat.opacity = W
    // pulses: in along the ray, then out along the reflection (or, dimmer, through the glass); driven by
    // scroll progress and the animation clock, so they move while the reader scrolls and settle when still
    const t = frames.t * 0.35 + page.productP * 1.5
    for (const r of rig.rays) {
      const f = (t + r.offset) % 1
      if (f < 0.55) r.pulse.position.lerpVectors(r.start, r.hit, f / 0.55)
      else r.pulse.position.lerpVectors(r.hit, r.end, (f - 0.55) / 0.45)
      r.pulse.scale.setScalar(f >= 0.55 && r.passes ? 0.05 : 0.09)
    }
  })

  return <primitive object={rig.root} />
}
