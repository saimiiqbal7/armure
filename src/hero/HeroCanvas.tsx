import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { HeroScene } from './HeroScene'
import { frames } from './frames'

type Props = {
  /** Touch-first device: lower DPR cap and the expensive extras off (see HeroScene). */
  isTouch: boolean
  reduced: boolean
  capture?: boolean
  /** capture only: car parked in the middle instead of at the start of its drive (OG image) */
  parked?: boolean
}

/** DPR steps the PerformanceMonitor moves between (below the device cap). */
const DPR_FLOOR = 0.85
const DPR_STEP = 0.75
/** Stop adapting after this many up/down changes (flip-flopping) and keep the DPR reached. */
const MAX_FLIPS = 4

/**
 * Lazy-loaded WebGL scene. Prototype camera: fov 36, (6.5, 2.6, 6.2).
 *
 * Rendering is on demand (frames.ts): scroll and active animations request frames; a still page renders
 * none, and a hidden tab renders none at all. DPR is capped at 1.5 on touch devices and 2 elsewhere
 * (never above the screen's own), and PerformanceMonitor steps it down when the frame rate falls and back
 * up when it recovers.
 */
export default function HeroCanvas({ isTouch, reduced, capture, parked }: Props) {
  const maxDpr = capture ? 1 : Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2)
  const [dpr, setDpr] = useState(maxDpr)
  const [hidden, setHidden] = useState(() => document.hidden)
  // PerformanceMonitor counts frames per time window, which reads an idle (demand) page as a slow one.
  // Remount it whenever the scene goes idle so it only ever measures continuous runs of frames.
  const [epoch, setEpoch] = useState(0)
  const [flips, setFlips] = useState(0)

  useEffect(() => {
    const onVis = () => {
      setHidden(document.hidden)
      if (!document.hidden) frames.kick()
    }
    document.addEventListener('visibilitychange', onVis)
    frames.onIdle = () => setEpoch((e) => e + 1)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      frames.onIdle = null
      frames.setInvalidate(null)
    }
  }, [])

  const adapting = !capture && flips < MAX_FLIPS

  return (
    // `legacy` disables colour management: the prototype ran three r128, which treated hex
    // colours as linear. This reproduces its exact paint, floor and fog tones.
    <Canvas
      legacy
      shadows="percentage"
      dpr={dpr}
      frameloop={capture ? 'always' : hidden ? 'never' : 'demand'}
      camera={{ fov: 36, near: 0.1, far: 100, position: [6.5, 2.6, 6.2] }}
      // MSAA off on touch: at 1.5x DPR the edges hold up, and it saves a resolve every frame.
      gl={{ antialias: !isTouch, powerPreference: 'high-performance', preserveDrawingBuffer: !!capture }}
      onCreated={({ gl, invalidate }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.outputColorSpace = THREE.SRGBColorSpace
        frames.setInvalidate(() => invalidate())
        frames.kick()
      }}
      aria-label="3D car with Armure paint protection film being installed and hit by road debris"
      style={{ position: 'absolute', inset: 0 }}
    >
      {adapting && (
        <PerformanceMonitor
          key={epoch}
          bounds={() => [40, 58]}
          onIncline={() => {
            setDpr((d) => Math.min(maxDpr, d / DPR_STEP))
            setFlips((f) => f + 1)
          }}
          onDecline={() => {
            setDpr((d) => Math.max(DPR_FLOOR, d * DPR_STEP))
            setFlips((f) => f + 1)
          }}
        />
      )}
      <Suspense fallback={null}>
        <HeroScene reduced={reduced} capture={capture} parked={parked} isTouch={isTouch} />
      </Suspense>
    </Canvas>
  )
}
