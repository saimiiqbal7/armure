import { installers, cityById } from '../data/installers'
import { SectionHeading } from '../components/SectionHeading'
import { PhoneIcon, PinIcon } from '../components/Icons'
import { telHref } from '../lib/links'

export function FindInstaller() {
  return (
    <section id="installers" aria-labelledby="installers-heading" className="section" data-scene="installers" data-veil="0.6">
      <div className="container-x">
        <SectionHeading
          id="installers-heading"
          eyebrow="Installers"
          title="Find a certified installer"
          lead="Armure is installed only by trained partners. Pick your city to find your nearest one."
        />

        <ul className="mt-10 grid gap-4 lg:grid-cols-3">
          {installers.map((i) => (
            <li key={i.id} className="card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg uppercase">{i.name}</h3>
                {i.type === 'dealership' && <span className="shrink-0 bg-mustard/15 px-2.5 py-0.5 text-xs font-semibold text-mustard">Dealership</span>}
              </div>
              <p className="mt-3 flex items-start gap-2 text-sm text-steel">
                <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {i.address} ({cityById(i.city).name})
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <a href={telHref(i.phones[0])} className="btn btn-ghost !min-h-10 !px-4 text-sm">
                  <PhoneIcon className="h-4 w-4" /> Call {i.phones[0]}
                </a>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-sm text-steel">
          <a href="#contact" className="text-bone underline decoration-mustard underline-offset-4 hover:text-mustard">
            Want to become an Armure installer?
          </a>
        </p>
      </div>
    </section>
  )
}
