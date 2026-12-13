import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { isTouchDevice, liteReason, onFirstInteraction, type LiteReason } from '../lib/device'
import { heroStore, useHero } from './store'
import { startDirector } from './director'

/** The 3D chunk (three.js, r3f, drei, the scene). Requested only once the device passes liteReason(). */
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
  const [touch, setTouch] = useState(false)
  const [lite, setLite] = useState<LiteReason | null>(null)
  const { ready, failed } = useHero()

  useEffect(() => {
    // Low-end, reduced-motion, Save-Data or no WebGL2: keep the poster, never download three.js.
    const why = liteReason()
    if (why) {
      setLite(why)
      setMode('static')
      return
    }
    setTouch(isTouchDevice())
    setMode('live')
    // Load the 3D chunk + model after first paint: on first interaction (scrolling counts), or shortly after load.
    onFirstInteraction(() => setMount(true), 2500)
  }, [])

  useEffect(() => startDirector(veil.current), [])

  // Lets the page swap its static fallbacks (e.g. the product layer diagrams) for the live 3D versions.
  useEffect(() => {
    document.documentElement.dataset.stage = mode === 'live' && !failed ? 'live' : mode === 'static' || failed ? 'static' : 'pending'
  }, [mode, failed])

  const live = mode === 'live'

  return (
    <div className="stage" aria-hidden="true" data-mode={mode} data-lite={lite ?? undefined}>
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
              <HeroCanvas isTouch={touch} reduced={false} />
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
