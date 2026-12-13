import { useSyncExternalStore } from 'react'
import type { Finish } from '../data/films'

/** Shared state between the 3D scene (writes) and the DOM (reads). */
export type HeroSnapshot = {
  ready: boolean
  failed: boolean
}

let snap: HeroSnapshot = { ready: false, failed: false }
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

export const useHero = () => useSyncExternalStore(heroStore.subscribe, heroStore.get, heroStore.get)

/**
 * Scroll story position, 0..SCREENS.length.
 * `target` is written by the DOM on scroll; the scene eases `u` towards it every frame.
 */
export const scrollStory = { target: 0, u: 0 }

/** Page scenes after the hero (see Stage.tsx / director.ts). Each section sets one with data-scene. */
export type SceneName = 'hero' | 'podcast' | 'about' | 'partners' | 'products' | 'warranty' | 'installers' | 'band' | 'contact'
/** Car finish while a product row is centred (Products section). Defined with the film data. */
export type { Finish }

/** Written by the DOM director on scroll, read by the 3D scene each frame. */
export const page: {
  scene: SceneName
  p: number
  finish: Finish
  /** product row under the middle of the screen (data-product), and how far through it the reader is */
  product: string | null
  productP: number
  /** 0..1: the installers route map sets this while its gold dot travels; the car "drives" harder in sync */
  driveBoost: number
} = { scene: 'hero', p: 0, finish: 'gloss', product: null, productP: 0, driveBoost: 0 }
