import { useEffect } from 'react'
import { prefersReducedMotion } from './device'

/**
 * Light fade-up reveals for elements marked `data-reveal` below the hero.
 * GSAP is loaded on demand so it never weighs on first paint. Content is visible
 * without JS and with reduced motion (no initial hidden state is server-rendered).
 */
export function useReveal() {
  useEffect(() => {
    if (prefersReducedMotion()) return
    let ctx: { revert: () => void } | undefined
    let cancelled = false
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ default: gsap }, { ScrollTrigger }]) => {
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      ctx = gsap.context(() => {
        const els = gsap.utils.toArray<HTMLElement>('[data-reveal]').filter((el) => el.getBoundingClientRect().top > window.innerHeight)
        gsap.set(els, { autoAlpha: 0, y: 28 })
        ScrollTrigger.batch(els, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }),
        })
      })
    })
    return () => {
      cancelled = true
      ctx?.revert()
    }
  }, [])
}
