import { useEffect, useRef, type MouseEvent } from 'react'
import { prefersReducedMotion } from '../lib/device'
import { ACT1_IN, ACT1_OUT, INTRO, INTRO_OUT, SCREENS, SCREEN_VH, phase } from './stages'
import { scrollStory } from './store'
import { frames } from './frames'

/**
 * Where each scrolling text panel rests in the story (story position u at which its top edge is at REST).
 * Screens 2 and 3, then the closing call to action. Screen 1's text is not a panel: it is pinned on the
 * left with the intro (see the "hero-fixed" layer below).
 */
const PANEL_AT: Record<number, number> = { 1: 1.2, 2: 2.55, 3: 3 }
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

/** Headline words, with one word coloured (red without film, gold with). */
function Head({ s }: { s: (typeof SCREENS)[number] }) {
  return (
    <>
      {s.head.split(' ').map((w, i, all) => (
        <span key={i} data-accent={i === s.accent ? s.tone : undefined}>
          {w}
          {i < all.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const fixed = useRef<HTMLDivElement>(null)
  const intro = useRef<HTMLDivElement>(null)
  const act1 = useRef<HTMLDivElement>(null)
  const panels = useRef<Record<number, HTMLDivElement | null>>({})
  const nums = useRef<Record<number, HTMLSpanElement | null>>({})
  const cue = useRef<HTMLDivElement>(null)
  const skipRef = useRef<HTMLAnchorElement>(null)
  // Scroll → story position (read by the 3D scene), the pinned intro/act 1 text, and the panels' parallax.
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

      // intro → act 1, in the same place on the left (bottom third on portrait screens)
      const oIntro = 1 - phase(u, INTRO_OUT)
      const oAct1 = phase(u, ACT1_IN) * (1 - phase(u, ACT1_OUT))
      if (intro.current) {
        intro.current.style.opacity = oIntro.toFixed(3)
        intro.current.style.transform = still ? '' : `translate3d(0, ${(-(1 - oIntro) * 16).toFixed(1)}px, 0)`
        // the intro's buttons only take clicks and focus while it is showing
        const on = oIntro > 0.5
        intro.current.style.pointerEvents = on ? 'auto' : 'none'
        intro.current.querySelectorAll('a').forEach((a) => (a.tabIndex = on ? 0 : -1))
      }
      if (act1.current) {
        act1.current.style.opacity = oAct1.toFixed(3)
        act1.current.style.transform = still ? '' : `translate3d(0, ${((1 - phase(u, ACT1_IN)) * 18 - phase(u, ACT1_OUT) * 24).toFixed(1)}px, 0)`
      }
      fixed.current?.style.setProperty('--scrim', Math.max(oIntro, oAct1).toFixed(3))

      // "Scroll" cue: only before the visitor starts scrolling
      if (cue.current) cue.current.dataset.gone = String(u > 0.002)
      // the skip control: not during the intro (it has its own buttons), and gone once the story is over
      if (skipRef.current) skipRef.current.dataset.gone = String(oIntro > 0.5 || u >= SCREENS.length - 0.05)

      for (const key in panels.current) {
        const k = Number(key)
        const p = panels.current[k]
        if (!p) continue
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
      }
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

  const s1 = SCREENS[0]

  return (
    <section id="home" ref={ref} className="hero" aria-labelledby="hero-title" data-scene="hero" data-veil="0" style={{ ['--screens' as string]: SCREENS.length }}>
      {/* Skip the scroll story. Pinned under the header for the length of the hero (after the intro); always
          visible on touch/narrow screens, and on desktop it appears when it receives keyboard focus. */}
      <div className="hero-skip-pin">
        <a href="#products" className="hero-skip" ref={skipRef} onClick={jumpTo} data-gone="true">
          Skip to products
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 1.5v8M2.5 6 6 9.5 9.5 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
      </div>

      {/* Pinned for the length of the hero: the intro (before any scroll) and act 1's text, which takes its
          place as the first stones hit. Left third on landscape screens, bottom third on portrait. */}
      <div className="hero-fixed" ref={fixed}>
        <div className="hero-copy hero-intro" ref={intro}>
          <h1 id="hero-title" className="hero-intro__title">
            <span className="hero-intro__eyebrow">{INTRO.eyebrow}</span>
            <span className="hero-intro__head">{INTRO.headline}</span>
          </h1>
          <p className="hero-intro__sub">{INTRO.sub}</p>
          <div className="hero-intro__cta">
            <a href="#installers" className="btn btn-primary" onClick={jumpTo}>
              Find an installer
            </a>
            <a href="#products" className="btn btn-ghost" onClick={jumpTo}>
              See the films
            </a>
          </div>
        </div>

        <div className="hero-copy hero-act1" ref={act1} style={{ opacity: 0 }}>
          <p className="hero-step">{s1.step}</p>
          <p className="hero-head">
            <Head s={s1} />
          </p>
          <p className="hero-sub">{s1.sub}</p>
        </div>
      </div>

      <div className="hero-cue" ref={cue} aria-hidden="true">
        Scroll
      </div>

      {/* Screens 2 and 3: text panels that scroll over the fixed 3D stage (Stage.tsx). */}
      <div className="hero-panels">
        {SCREENS.map((s, k) =>
          k === 0 ? null : (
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
                  <Head s={s} />
                </p>
                <p className="hero-sub">{s.sub}</p>
              </div>
            </div>
          ),
        )}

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
