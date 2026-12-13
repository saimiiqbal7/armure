/** Client-only capability checks. Never call during SSR. */

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Touch-first device (phones, tablets): no hover, coarse pointer. */
export const isTouchDevice = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches)

export function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    // free the test context straight away (browsers cap live contexts)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

/** Why a visitor gets the static posters instead of the 3D scene (null: show the 3D scene). */
export type LiteReason = 'reduced-motion' | 'save-data' | 'low-memory' | 'few-cores' | 'no-webgl2' | 'forced'

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

/**
 * Decides, before any three.js code is requested, whether this device gets the 3D scene.
 * Posters instead when: prefers-reduced-motion, Save-Data, deviceMemory under 4 GB, fewer than 4 CPU cores,
 * or no WebGL2. 4 GB / 4-core phones get the lighter touch-device 3D (HeroCanvas), which also drops resolution
 * on its own if the frame rate falls. `?3d=on` / `?3d=off` override the check (for testing on any machine).
 */
export function liteReason(): LiteReason | null {
  const force = new URLSearchParams(location.search).get('3d')
  if (force === 'off') return 'forced'
  if (force === 'on') return hasWebGL2() ? null : 'no-webgl2'
  const nav = navigator as Nav
  if (prefersReducedMotion()) return 'reduced-motion'
  if (nav.connection?.saveData) return 'save-data'
  // deviceMemory is Chromium-only; elsewhere it is undefined and this check is skipped
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return 'low-memory'
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return 'few-cores'
  if (!hasWebGL2()) return 'no-webgl2'
  return null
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
