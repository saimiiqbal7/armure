import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { HeroScene } from './HeroScene'

type Props = {
  /** false pauses rendering (hero offscreen) */
  active: boolean
  isMobile: boolean
  reduced: boolean
  capture?: boolean
}

/** Lazy-loaded WebGL hero. Prototype camera: fov 36, (6.5, 2.6, 6.2). */
export default function HeroCanvas({ active, isMobile, reduced, capture }: Props) {
  const maxDpr = capture ? 1 : isMobile ? 1.5 : 2
  const [dpr, setDpr] = useState(maxDpr)

  return (
    // `legacy` disables colour management: the prototype ran three r128, which treated hex
    // colours as linear. This reproduces its exact paint, floor and fog tones.
    <Canvas
      legacy
      shadows="percentage"
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 36, near: 0.1, far: 100, position: [6.5, 2.6, 6.2] }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!capture }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
      aria-label="3D car with Armure paint protection film being installed and hit by road debris"
      style={{ position: 'absolute', inset: 0 }}
    >
      {!capture && (
        <PerformanceMonitor
          bounds={() => [40, 58]}
          flipflops={3}
          onIncline={() => setDpr(maxDpr)}
          onDecline={() => setDpr(1)}
          onFallback={() => setDpr(0.85)}
        />
      )}
      <Suspense fallback={null}>
        <HeroScene reduced={reduced} capture={capture} isMobile={isMobile} />
      </Suspense>
    </Canvas>
  )
}
