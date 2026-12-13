import { useMemo, useState } from 'react'
import installers from '../data/installers.json'
import { SectionHeading } from '../components/SectionHeading'
import { PhoneIcon, PinIcon, SearchIcon } from '../components/Icons'

export type Installer = (typeof installers)[number]

export function FindInstaller() {
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return installers
    return installers.filter((i) =>
      [i.name, i.city, i.state, i.address, ...i.films].some((v) => v.toLowerCase().includes(q)),
    )
  }, [query])

  return (
    <section id="installers" aria-labelledby="installers-heading" className="section" data-scene="installers" data-veil="0.6">
      <div className="container-x">
        <SectionHeading
          id="installers-heading"
          eyebrow="Find an installer"
          title="Fitted by people who know the film"
          lead="Search by city, state or film. Certified installers are trained on Armure film and can register your warranty."
        />

        <form role="search" className="mt-10 max-w-xl" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="installer-search" className="sr-only">
            Search installers by city, state or film
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-steel" />
            <input
              id="installer-search"
              type="search"
              className="input !pl-12"
              placeholder="City, state or film"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="address-level2"
            />
          </div>
        </form>

        <p className="mt-6 text-sm text-steel" aria-live="polite">
          {results.length} installer{results.length === 1 ? '' : 's'} found
        </p>

        <ul className="mt-4 grid gap-4 lg:grid-cols-3">
          {results.map((i) => (
            <li key={i.id} className="card flex flex-col p-6" data-reveal>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg uppercase">{i.name}</h3>
                {i.certified && (
                  <span className="shrink-0 bg-mustard/15 px-2.5 py-0.5 text-xs font-semibold text-mustard">
                    Certified
                  </span>
                )}
              </div>
              <p className="mt-3 flex items-start gap-2 text-sm text-steel">
                <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {i.address}
              </p>
              <p className="mt-2 text-sm text-steel">Films: {i.films.join(', ')}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <a href={`tel:${i.phone.replace(/[^\d+]/g, '')}`} className="btn btn-ghost !min-h-10 !px-4 text-sm">
                  <PhoneIcon className="h-4 w-4" /> Call
                </a>
                <a href={i.website} className="btn btn-ghost !min-h-10 !px-4 text-sm" target="_blank" rel="noopener noreferrer">
                  Website
                </a>
              </div>
            </li>
          ))}
        </ul>
        {results.length === 0 && (
          <p className="mt-4 text-steel">
            No installer listed there yet. <a href="#quote" className="text-mustard underline">Ask us</a> and we will point you to the nearest one.
          </p>
        )}
      </div>
    </section>
  )
}
