/** Client-only capability checks. Never call during SSR. */

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Touch-first device (phones, tablets): no hover, coarse pointer. */
export const isTouchDevice = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches)

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const onIdleAfterLoad = (cb: () => void) => {
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
    .requestIdleCallback
  const run = () => (ric ? ric(cb, { timeout: 2000 }) : setTimeout(cb, 300))
  if (document.readyState === 'complete') run()
  else window.addEventListener('load', run, { once: true })
}

/**
 * Runs `cb` once, on the first sign of user intent (scroll, touch, pointer, key),
 * or after `fallbackMs` of idle time after load. Keeps heavy work out of the initial load.
 */
export function onFirstInteraction(cb: () => void, fallbackMs: number) {
  const events = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'] as const
  let done = false
  let timer = 0
  const run = () => {
    if (done) return
    done = true
    events.forEach((e) => window.removeEventListener(e, run))
    window.clearTimeout(timer)
    cb()
  }
  events.forEach((e) => window.addEventListener(e, run, { passive: true, once: true }))
  onIdleAfterLoad(() => {
    timer = window.setTimeout(run, fallbackMs)
  })
}
