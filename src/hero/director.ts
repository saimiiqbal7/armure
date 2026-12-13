import { page, type Finish, type SceneName } from './store'
import { frames } from './frames'

/**
 * Scroll director for the fixed 3D backdrop. Every page section carries `data-scene` (and optionally
 * `data-veil`, the darkness of the veil behind its text). The section under the middle of the viewport
 * is the active scene; `p` is how far through it the reader is. Product rows add `data-finish`.
 */
export function startDirector(veil: HTMLElement | null) {
  let raf = 0
  const update = () => {
    raf = 0
    const mid = window.innerHeight / 2
    const scenes = document.querySelectorAll<HTMLElement>('[data-scene]')
    for (const el of scenes) {
      const r = el.getBoundingClientRect()
      if (r.top <= mid && r.bottom > mid) {
        page.scene = el.dataset.scene as SceneName
        page.p = Math.min(1, Math.max(0, (mid - r.top) / r.height))
        // portrait phones: text-heavy sections get a darker veil, so paragraphs don't run across the car
        // (the 3D moments, with low veils, are left alone)
        const v = Number(el.dataset.veil ?? '0.6')
        const portrait = window.innerWidth < window.innerHeight
        if (veil) veil.style.opacity = String(portrait && v >= 0.5 ? Math.min(0.9, v + 0.25) : v)
        break
      }
    }
    let finish: Finish = 'gloss'
    let product: string | null = null
    let productP = 0
    for (const el of document.querySelectorAll<HTMLElement>('[data-product]')) {
      const r = el.getBoundingClientRect()
      if (r.top <= mid && r.bottom > mid) {
        finish = (el.dataset.finish as Finish) ?? 'gloss'
        product = el.dataset.product ?? null
        productP = Math.min(1, Math.max(0, (mid - r.top) / r.height))
      }
    }
    page.finish = finish
    page.product = product
    page.productP = productP
    frames.kick()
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
}
