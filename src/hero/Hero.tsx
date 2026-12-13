import { useEffect, useRef, type MouseEvent } from 'react'
import { site } from '../config/site'
import { prefersReducedMotion } from '../lib/device'
import { SCREENS, SCREEN_VH } from './stages'
import { scrollStory } from './store'
import { frames } from './frames'

/**
 * Where each text panel sits (the last one is the closing call to action, after the three screens). in the scroll (story position u at which it rests at REST).
 * Panel 1 is on screen from the first paint; the others arrive as their effect starts.
 */
const PANEL_AT = [0, 1.2, 2.55, 3]
/** Resting height of a panel's top edge (fraction of the viewport): below the car. */
const REST = 0.68
/** Panels drift at 0.75x the page; the outlined numerals behind them move faster. */
const PANEL_SPEED = 0.75
const NUM_EXTRA = 0.55

/** Smooth-scroll to the section a hero link points at and move focus there (instant with reduced motion). */
function jumpTo(e: MouseEvent<HTMLAnchorElement>) {
  const id = e.currentTarget.hash.slice(1)
  const target = document.getElementById(id)
  if (!target) return // no JS target: the plain #id link still works
  e.preventDefault()
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(null, '', `#${id}`)
  // focus the section (labelled by its heading); the heading itself may still be hidden by the reveal animation
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const nums = useRef<(HTMLSpanElement | null)[]>([])
  const cue = useRef<HTMLDivElement>(null)
  const skipRef = useRef<HTMLAnchorElement>(null)
  // Scroll → story position (read by the 3D scene) and the panels' parallax.
  useEffect(() => {
    const still = prefersReducedMotion()
    let raf = 0
    const update = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const vh = window.innerHeight
      const rect = el.getBoundingClientRect()
      const unit = (rect.height - vh) / SCREENS.length // one screen of scrolling, in px
      const u = Math.min(SCREENS.length, Math.max(0, -rect.top / unit))
      scrollStory.target = u
      frames.kick()
      if (cue.current) cue.current.style.opacity = String(Math.max(0, 1 - u * 6))
      // the skip control leaves once the story is over (the page below has its own navigation)
      if (skipRef.current) skipRef.current.dataset.gone = String(u >= SCREENS.length - 0.05)
      panels.current.forEach((p, k) => {
        if (!p) return
        // natural position of the panel's top edge (fraction of the viewport), then slowed around REST
        const y = (rect.top + p.offsetTop) / vh
        const shift = still ? 0 : (REST - y) * (1 - PANEL_SPEED)
        const shown = y + shift
        p.style.transform = `translate3d(0, ${(shift * vh).toFixed(1)}px, 0)`
        // fade in from the bottom edge; fade out before the text climbs over the car
        const o = Math.min(1, Math.max(0, (1.02 - shown) / 0.14)) * Math.min(1, Math.max(0, (shown - 0.53) / 0.12))
        p.style.opacity = o.toFixed(3)
        // only the closing panel has links: clickable only while it is clearly visible
        if (k === SCREENS.length) p.style.pointerEvents = o > 0.5 ? 'auto' : 'none'
        const n = nums.current[k]
        if (n && !still) n.style.transform = `translate3d(0, ${((y - REST) * NUM_EXTRA * vh).toFixed(1)}px, 0)`
      })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section id="home" ref={ref} className="hero" aria-labelledby="hero-title" data-scene="hero" data-veil="0" style={{ ['--screens' as string]: SCREENS.length }}>
      {/* Page heading for search engines and screen readers; not shown visually. */}
      <h1 id="hero-title" className="sr-only">
        {`${site.name}: ${site.tagline}`}
      </h1>

      {/* Skip the scroll story. Pinned under the header for the length of the hero; always visible on
          touch/narrow screens, and on desktop it appears when it receives keyboard focus. */}
      <div className="hero-skip-pin">
        <a href="#products" className="hero-skip" ref={skipRef} onClick={jumpTo}>
          Skip to products
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 1.5v8M2.5 6 6 9.5 9.5 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
      </div>

      <div className="hero-cue" ref={cue} aria-hidden="true">
        Scroll
      </div>

      {/* One text panel per screen; they scroll over the fixed 3D stage (Stage.tsx). */}
      <div className="hero-panels">
        {SCREENS.map((s, k) => (
          <div
            key={s.step}
            className="hero-panel"
            style={{ ['--top' as string]: PANEL_AT[k] * SCREEN_VH + REST * 100 }}
            ref={(el) => {
              panels.current[k] = el
            }}
          >
            <div className="hero-panel__inner">
              <span
                className="hero-num"
                aria-hidden="true"
                ref={(el) => {
                  nums.current[k] = el
                }}
              >
                {String(k + 1).padStart(2, '0')}
              </span>
              <p className="hero-step">{s.step}</p>
              <p className="hero-head">
                {s.head.split(' ').map((w, i, all) => (
                  <span key={i} data-accent={i === s.accent ? s.tone : undefined}>
                    {w}
                    {i < all.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
              <p className="hero-sub">{s.sub}</p>
            </div>
          </div>
        ))}

        {/* Closing call to action: arrives as the story ends, then scrolls away with the hero. */}
        <div
          className="hero-panel"
          style={{ ['--top' as string]: PANEL_AT[SCREENS.length] * SCREEN_VH + REST * 100 }}
          ref={(el) => {
            panels.current[SCREENS.length] = el
          }}
        >
          <div className="hero-panel__inner">
            <p className="hero-head hero-head--cta">Protect yours.</p>
            <div className="hero-cta">
              <a href="#products" className="btn btn-primary" onClick={jumpTo}>
                See the films
              </a>
              <a href="#installers" className="btn btn-ghost" onClick={jumpTo}>
                Find an installer
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
