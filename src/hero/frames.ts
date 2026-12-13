/**
 * Demand-driven rendering. The canvas runs with frameloop="demand": nothing renders unless something
 * asks for a frame. Scroll and resize (director.ts, Hero.tsx) call `kick()`; the scene keeps asking for
 * frames while anything is still easing, and for a short while after the last input so ambient motion
 * (dust, film sheen, light sweep, road) can play and then slow to rest. A still page renders zero frames.
 *
 * Kept free of three.js imports: the director lives in the main bundle.
 */

/** Ambient motion keeps playing this long after the last scroll/resize... */
export const AMBIENT_MS = 3000
/** ...then slows to a stop over this long. */
export const AMBIENT_FADE_MS = 800

let invalidate: (() => void) | null = null

export const frames = {
  /** performance.now() of the last scroll/resize */
  lastInput: 0,
  /** Animation clock (seconds). Advances only while ambient motion plays, so nothing jumps after an idle spell. */
  t: 0,
  /** Set by PageFx each frame: true while its lights/finish are still easing. */
  fxBusy: false,
  /** Set by the product scenes (layer X-ray, window film) each frame: true while they are still easing. */
  productBusy: false,
  /** Called once when the scene stops asking for frames (HeroCanvas uses it to reset the FPS monitor). */
  onIdle: null as (() => void) | null,

  /** Registered by the canvas; null while it is unmounted. */
  setInvalidate(fn: (() => void) | null) {
    invalidate = fn
  },
  /** User input happened: restart ambient motion and request a frame. */
  kick() {
    frames.lastInput = performance.now()
    invalidate?.()
  },
}

/** 1 while ambient motion should play, easing to 0 after the input goes quiet. */
export function ambientFactor(now = performance.now()) {
  const idle = now - frames.lastInput - AMBIENT_MS
  return idle <= 0 ? 1 : Math.max(0, 1 - idle / AMBIENT_FADE_MS)
}
