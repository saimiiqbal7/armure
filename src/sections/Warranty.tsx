import { site } from '../config/site'
import { SectionHeading } from '../components/SectionHeading'

const covered = [
  { title: 'Yellowing', body: 'The film stays clear. It will not turn yellow from UV or heat during the warranty period.' },
  { title: 'Cracking', body: 'The film stays flexible. It will not craze or crack on curves, edges or in cold weather.' },
  { title: 'Peeling', body: 'The film stays put. Edges will not lift or bubble when installed by an authorised installer.' },
]

export function Warranty() {
  return (
    <section id="warranty" aria-labelledby="warranty-heading" className="section" data-scene="warranty" data-veil="0.6">
      <div className="container-x grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <SectionHeading
            id="warranty-heading"
            eyebrow="Warranty"
            title="Covered for years. Some for life."
            lead="Every Armure film carries a manufacturer warranty, from 5 years to lifetime depending on the film. Register your install and keep your installer's invoice."
          />
          <a href={site.warrantyTermsUrl} className="btn btn-ghost mt-8">
            Read full warranty terms
          </a>
        </div>
        <ul className="grid gap-4">
          {covered.map((c, i) => (
            <li key={c.title} className="card flex gap-5 p-6" data-reveal>
              <span className="font-display text-sm text-mustard">0{i + 1}</span>
              <div>
                <h3 className="font-display text-lg uppercase">{c.title}</h3>
                <p className="mt-1.5 text-steel">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
