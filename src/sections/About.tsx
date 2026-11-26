import { ImageSlot } from '../components/ImageSlot'

/** Full-width navy band over a dimmed background image (as on the current site). */
export function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative isolate overflow-hidden">
      {/* Background image: replace `src` with a wide workshop/install photo (e.g. /about/background.webp) */}
      <ImageSlot src={undefined} alt="" label="About background image" className="absolute inset-0 -z-10 opacity-60" />
      <div className="absolute inset-0 -z-10 bg-night/70" aria-hidden="true" />
      <div className="section container-x">
        <div className="max-w-3xl border-l-4 border-mustard bg-navy/90 p-8 shadow-2xl shadow-black/40 md:p-12" data-reveal>
          <p className="eyebrow">Who we are</p>
          <h2 id="about-heading" className="heading mt-3">
            About us
          </h2>
          <p className="mt-6 text-lg text-bone/90">
            Armure makes automotive paint protection film. It shields your paint from scratches, stone chips and the
            elements, and keeps the showroom finish you paid for.
          </p>
          <p className="mt-4 text-steel">
            Every film is built from premium raw materials and fitted by trained installers, so the protection lasts as
            long as the warranty says it will.
          </p>
        </div>
      </div>
    </section>
  )
}
