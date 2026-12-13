import { useEffect } from 'react'
import HeroCanvas from './HeroCanvas'
import { useHero } from './store'
import { site } from '../config/site'

declare global {
  interface Window {
    __captureReady?: boolean
  }
}

/**
 * /?capture=desktop | mobile | og
 * One frozen frame of the hero (the opening frame of the scroll story), for the poster images and the OG image.
 * Used by scripts/render-posters.ts.
 */
export function CaptureView() {
  const kind = new URLSearchParams(location.search).get('capture') ?? 'desktop'
  const { ready } = useHero()
  const dims = kind === 'mobile' ? [720, 1280] : kind === 'og' ? [1200, 630] : [1600, 900]

  useEffect(() => {
    if (!ready) return
    let n = 0
    const tick = () => (++n > 45 ? (window.__captureReady = true) : requestAnimationFrame(tick))
    tick()
  }, [ready])

  return (
    <div id="capture" style={{ position: 'relative', width: dims[0], height: dims[1], overflow: 'hidden' }}>
      <HeroCanvas isTouch={false} reduced capture parked={kind === 'og'} />
      {kind === 'og' && (
        <div className="absolute inset-0 flex flex-col justify-end p-14" style={{ background: 'linear-gradient(to top, rgb(7 12 31 / .95), rgb(7 12 31 / .6) 40%, rgb(7 12 31 / 0) 65%)' }}>
          <img src="/brand/logo.webp" alt="" style={{ height: 110, width: 'auto', alignSelf: 'flex-start' }} />
          <p className="mt-5 font-display text-5xl uppercase leading-none text-bone">{site.tagline}</p>
        </div>
      )}
    </div>
  )
}
