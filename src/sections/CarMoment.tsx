import { site } from '../config/site'

/**
 * Car moment before Contact (replaces the old full-width image band). No veil: the 3D car is the image.
 * While it scrolls past, the car turns and a gold scan line passes over the film (HeroScene, scene "band").
 */
export function CarMoment() {
  return (
    <section aria-label={site.tagline} className="car-moment" data-scene="band" data-veil="0">
      <p className="car-moment__line" data-reveal>
        <span className="text-mustard">Armure</span> | {site.tagline}
      </p>
    </section>
  )
}
