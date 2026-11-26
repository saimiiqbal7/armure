import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { site } from '../config/site'
import { hasWebGL, isMobileViewport, onFirstInteraction, prefersReducedMotion } from '../lib/device'
import { CHAPTERS, RESULT_CHAPTER } from './stages'
import { heroStore, layerOverlay, playAnchor, progressBar, useHero } from './store'
import { LAYERS } from './layers'
import { HeroCaption } from './HeroCaption'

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

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const [mode, setModeState] = useState<Mode>('pending')
  const [mount, setMount] = useState(false)
  const [active, setActive] = useState(true)
  const [reduced, setReduced] = useState(false)
  const [mobile, setMobile] = useState(false)
  const { chapter, chipsWithout, ready, failed, playback } = useHero()

  useEffect(() => {
    setMobile(isMobileViewport())
    setReduced(prefersReducedMotion())
    if (!hasWebGL()) {
      setModeState('static')
      return
    }
    setModeState('live')
    // Load the 3D chunk + model after first paint: on first interaction, or shortly after load.
    onFirstInteraction(() => setMount(true), 2500)
  }, [])

  // Pause rendering while the hero is offscreen.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const live = mode === 'live'
  // No WebGL: poster + result caption only.
  const current = CHAPTERS[mode === 'static' ? RESULT_CHAPTER : chapter]
  const showLoading = live && mount && !ready && !failed && playback !== 'idle'
  // Reduced motion holds the result frame: no play button. No WebGL: same.
  const story = mode !== 'static' && !reduced
  const idle = story && playback === 'idle'

  const play = () => {
    setMount(true)
    heroStore.set({ playback: 'playing' })
  }

  return (
    <section id="home" ref={ref} className="hero" aria-labelledby="hero-title" data-chapter={chapter} data-playback={story ? playback : 'static'}>
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet="/hero/poster-mobile.webp" />
        <img
          src="/hero/poster.webp"
          alt="Blue Mercedes-Benz 300 SL in a dark studio, protected by Armure film"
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
              <HeroCanvas active={active} isMobile={mobile} reduced={reduced} />
            </Suspense>
          </LoadBoundary>
        </div>
      )}

      {/* Labels for the "Engineered in layers" chapter, positioned each frame by LayerDetail */}
      <div
        className="layer-labels"
        aria-hidden="true"
        ref={(el) => {
          layerOverlay.root = el
        }}
      >
        {LAYERS.map((l, i) => (
          <div
            key={l.id}
            className="layer-label"
            data-kind={l.kind}
            ref={(el) => {
              layerOverlay.rows[i] = el
            }}
          >
            <span className="layer-label__line" />
            <span className="layer-label__text">{l.label}</span>
          </div>
        ))}
      </div>

      {/* Play button sits on the car; HeroScene moves it to the car's projected centre each frame */}
      {idle && (
        <button
          type="button"
          className="hero-play"
          onClick={play}
          ref={(el) => {
            playAnchor.el = el
          }}
        >
          <span className="hero-play__disc" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30">
              <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="hero-play__label">Play the story</span>
        </button>
      )}

      {showLoading && <div className="hero-loading">Loading car</div>}
      {failed && <div className="hero-loading">The car model did not load. Reload the page to try again.</div>}

      <div className="hero-ui">
        <div className="hero-top">
          {/* Page heading for search engines and screen readers; not shown visually. */}
          <h1 id="hero-title" className="sr-only">
            {`${site.name}: ${site.tagline}`}
          </h1>
        </div>

        <div className="hero-bottom">
          {idle ? (
            <div className="hero-intro">
              <p className="cap-step">
                <span className="cap-rule" aria-hidden="true" />
                <span>Armure paint protection film</span>
                <span className="cap-rule cap-rule--end" aria-hidden="true" />
              </p>
              <p className="hero-intro__head" aria-hidden="true">
                {site.tagline}
              </p>
            </div>
          ) : (
            <HeroCaption
              key={story ? 'story' : 'static'}
              chapter={mode === 'static' ? RESULT_CHAPTER : chapter}
              chipsWithout={chipsWithout}
              intro={story}
            />
          )}
          {story && playback === 'done' && (
            <div className="hero-end">
              <button type="button" className="hero-replay" onClick={play}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor" />
                </svg>
                Replay
              </button>
              <a href="#podcast" className="hero-replay hero-next">
                Explore Armure
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M11 4h2v12.2l5.3-5.3 1.4 1.4L12 20l-7.7-7.7 1.4-1.4 5.3 5.3z" fill="currentColor" />
                </svg>
              </a>
            </div>
          )}
          {live && !idle && (
            // Story progress: two acts, three chapters each. Decorative; the captions carry the content.
            <div className="story" aria-hidden="true">
              <div className="story-acts">
                <span data-on={current.act === 1}>Without Armure PPF</span>
                <span data-on={current.act === 2}>With Armure PPF</span>
              </div>
              <div
                className="story-bar"
                ref={(el) => {
                  progressBar.el = el
                }}
              >
                {CHAPTERS.map((c, i) => (
                  <span key={c.step} className="story-seg" data-act={c.act} style={{ ['--i' as string]: `var(--p${i}, 0)` }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
