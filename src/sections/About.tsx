/** Navy card over the 3D car (a showroom light sweeps along it while this is in view). */
export function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative isolate overflow-hidden" data-scene="about" data-veil="0.25">
      <div className="section container-x">
        <div className="max-w-3xl rounded-2xl border-l-4 border-mustard bg-navy/90 p-8 shadow-2xl shadow-black/40 md:p-12" data-reveal>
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
