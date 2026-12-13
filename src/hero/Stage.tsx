import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { hasWebGL, isMobileViewport, onFirstInteraction, prefersReducedMotion } from '../lib/device'
import { heroStore, useHero } from './store'
import { startDirector } from './director'

const HeroCanvas = lazy(() => import('./HeroCanvas'))

type Mode = 'pending' | 'live' | 'static'

/** Catches a failed model download (useGLTF throws) and shows the prototype's message. */
class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    heroStore.set({ failed: true })
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * The 3D car, fixed behind the whole page. The hero's scroll story plays on it first; after that each
 * section (data-scene) does something to it. The veil darkens it behind text-heavy sections.
 */
export function Stage() {
  const veil = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<Mode>('pending')
  const [mount, setMount] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [mobile, setMobile] = useState(false)
  const { ready, failed } = useHero()

  useEffect(() => {
    setMobile(isMobileViewport())
    setReduced(prefersReducedMotion())
    if (!hasWebGL()) {
      setMode('static')
      return
    }
    setMode('live')
    // Load the 3D chunk + model after first paint: on first interaction (scrolling counts), or shortly after load.
    onFirstInteraction(() => setMount(true), 2500)
  }, [])

  useEffect(() => startDirector(veil.current), [])

  const live = mode === 'live'

  return (
    <div className="stage" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet="/hero/poster-mobile.webp" />
        <img
          src="/hero/poster.webp"
          alt=""
          className="hero-poster"
          width={1600}
          height={900}
          fetchPriority="high"
          data-hidden={live && ready}
        />
      </picture>

      {live && mount && (
        <div className="hero-canvas" data-ready={ready}>
          <LoadBoundary>
            <Suspense fallback={null}>
              <HeroCanvas active isMobile={mobile} reduced={reduced} />
            </Suspense>
          </LoadBoundary>
        </div>
      )}

      {live && mount && !ready && !failed && <div className="hero-loading">Loading car</div>}
      {failed && <div className="hero-loading">The car model did not load. Reload the page to try again.</div>}

      <div className="stage-veil" ref={veil} />
    </div>
  )
}
