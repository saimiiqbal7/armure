import { useSyncExternalStore } from 'react'

/** Shared state between the 3D loop (writes) and the DOM overlay (reads). */
export type HeroSnapshot = {
  /** current chapter index (see CHAPTERS) */
  chapter: number
  hits: number
  chips: number
  /** chips left by act 1, quoted in the result line */
  chipsWithout: number
  ready: boolean
  failed: boolean
  /** idle: waiting for the play button · playing: story running · done: holding the result */
  playback: 'idle' | 'playing' | 'done'
}

let snap: HeroSnapshot = { chapter: 0, hits: 0, chips: 0, chipsWithout: 0, ready: false, failed: false, playback: 'idle' }
const listeners = new Set<() => void>()

export const heroStore = {
  get: () => snap,
  set(patch: Partial<HeroSnapshot>) {
    let changed = false
    for (const k in patch) {
      const key = k as keyof HeroSnapshot
      if (snap[key] !== patch[key]) changed = true
    }
    if (!changed) return
    snap = { ...snap, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

/**
 * Story progress bar segments, written every frame without React re-renders.
 * The overlay registers its element; the loop sets one CSS variable per chapter (0–1).
 */
export const progressBar: { el: HTMLElement | null } = { el: null }

export const useHero = () => useSyncExternalStore(heroStore.subscribe, heroStore.get, heroStore.get)

/** Story clock for components inside the canvas (written by the main loop each frame). */
export const storyClock = { t: 0, chapter: 0, animate: true }

/** Layer-label overlay rows (DOM, outside the canvas), positioned by the 3D detail each frame. */
export const layerOverlay: { rows: (HTMLElement | null)[]; root: HTMLElement | null } = { rows: [], root: null }

/** Play button (DOM). While idle, the 3D loop pins it to the car's on-screen centre. */
export const playAnchor: { el: HTMLElement | null } = { el: null }
