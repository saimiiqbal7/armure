import { useRef, useState } from 'react'
import { cities, installersIn, nearestCity, type CityId, type Installer } from '../data/installers'
import { SectionHeading } from '../components/SectionHeading'
import { ArrowIcon, FacebookIcon, InstagramIcon, PhoneIcon, PinIcon, WhatsAppIcon } from '../components/Icons'
import { directionsHref, telHref, whatsappHref } from '../lib/links'
import { RouteMap, PLACE_NAME, placeCount, type Selection } from './RouteMap'

/** City groups in the list, alphabetical. */
const GROUPS: CityId[] = [...cities].sort((a, b) => a.name.localeCompare(b.name)).map((c) => c.id)
/** Chip row (all sizes on mobile; the map carries the cities on desktop). */
const CHIPS: Selection[] = ['all', 'twin', 'islamabad', 'rawalpindi', 'lahore', 'karachi', 'faisalabad', 'multan', 'peshawar', 'sargodha']

const shows = (sel: Selection, city: CityId) =>
  sel === 'all' || sel === city || (sel === 'twin' && (city === 'islamabad' || city === 'rawalpindi'))

/** Installer card: name, Dealership tag, full address and phone, then Call / WhatsApp (mobiles only) / Directions. */
function Card({ i }: { i: Installer }) {
  const phone = i.phones[0]
  const wa = whatsappHref(phone)
  return (
    <li className="installer-card">
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-display text-lg uppercase leading-tight">{i.name}</h4>
        {i.type === 'dealership' && <span className="installer-card__tag">Dealership</span>}
      </div>
      <p className="mt-3 flex items-start gap-2 text-sm text-bone/80">
        <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-steel" />
        {i.address}
      </p>
      <p className="mt-2 flex items-center gap-2 text-sm text-bone/80">
        <PhoneIcon className="h-4 w-4 shrink-0 text-steel" />
        {i.phones.join(', ')}
      </p>
      {(i.facebook || i.instagram) && (
        <p className="mt-3 flex gap-3">
          {i.facebook && (
            <a href={i.facebook} target="_blank" rel="noopener noreferrer" aria-label={`${i.name} on Facebook`} className="text-steel hover:text-mustard">
              <FacebookIcon className="h-5 w-5" />
            </a>
          )}
          {i.instagram && (
            <a href={i.instagram} target="_blank" rel="noopener noreferrer" aria-label={`${i.name} on Instagram`} className="text-steel hover:text-mustard">
              <InstagramIcon className="h-5 w-5" />
            </a>
          )}
        </p>
      )}
      <div className="installer-card__actions">
        <a href={telHref(phone)} className="installer-btn" aria-label={`Call ${i.name} on ${phone}`}>
          <PhoneIcon className="h-4 w-4" /> Call
        </a>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="installer-btn installer-btn--wa" aria-label={`WhatsApp ${i.name}`}>
            <WhatsAppIcon className="h-4 w-4" /> WhatsApp
          </a>
        )}
        <a href={directionsHref(i.name, i.address)} target="_blank" rel="noopener noreferrer" className="installer-btn" aria-label={`Directions to ${i.name}`}>
          <ArrowIcon className="h-4 w-4 -rotate-45" /> Directions
        </a>
      </div>
    </li>
  )
}

export function FindInstaller() {
  // every installer is in the HTML; the selection only hides other cities' groups
  const [sel, setSel] = useState<Selection>('all')
  // "Near me": geolocation only on click, worked out on the device; a successful result is reused
  const [near, setNear] = useState<{ status: 'idle' | 'asking' | 'ok' | 'error'; text?: string }>({ status: 'idle' })
  const found = useRef<CityId | null>(null)
  const findNearest = () => {
    if (found.current) {
      setSel(found.current)
      return
    }
    if (!('geolocation' in navigator)) {
      setNear({ status: 'error', text: 'Location is not available in this browser. Pick your city instead.' })
      return
    }
    setNear({ status: 'asking', text: 'Finding your nearest city…' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = nearestCity(pos.coords.latitude, pos.coords.longitude)
        found.current = c.id
        setSel(c.id)
        setNear({ status: 'ok', text: `Nearest to you: ${c.name}` })
      },
      (err) =>
        setNear({
          status: 'error',
          text: err.code === err.PERMISSION_DENIED ? 'Location access was declined. Pick your city instead.' : "Couldn't get your location. Pick your city instead.",
        }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    )
  }
  const total = GROUPS.reduce((n, c) => n + (shows(sel, c) ? installersIn(c).length : 0), 0)

  return (
    <section id="installers" aria-labelledby="installers-heading" className="section" data-scene="installers" data-veil="0.45">
      <div className="container-x">
        <SectionHeading
          id="installers-heading"
          eyebrow="Installers"
          title="Find a certified installer"
          lead="Armure is installed only by trained partners. Pick your city to find your nearest one."
        />

        <div className="installers-layout mt-10">
          <div className="installers-map">
            <div className="near-me">
              <button type="button" className="city-chip city-chip--near" onClick={findNearest} disabled={near.status === 'asking'}>
                <PinIcon className="h-4 w-4" /> Near me
              </button>
              <p className="near-me__msg" role="status" data-status={near.status}>
                {near.text}
              </p>
            </div>
            <div className="city-chips" role="group" aria-label="Choose a city">
              {CHIPS.map((c) => (
                <button key={c} type="button" className="city-chip" data-desktop={c === 'all' ? 'show' : 'hide'} aria-pressed={sel === c} onClick={() => setSel(c)}>
                  {c === 'all' ? 'All cities' : PLACE_NAME[c]}
                  {c !== 'all' && <span className="city-chip__n">{placeCount(c)}</span>}
                </button>
              ))}
            </div>
            <RouteMap selection={sel} onSelect={setSel} />
          </div>

          <div className="installers-list">
            <p className="text-sm text-steel" aria-live="polite">
              {sel === 'all' ? 'All cities' : PLACE_NAME[sel]}: {total} installer{total === 1 ? '' : 's'}
            </p>
            {GROUPS.map((c) => {
              const list = installersIn(c)
              const name = cities.find((x) => x.id === c)!.name
              return (
                <section key={c} className="mt-6" aria-labelledby={`city-${c}`} hidden={!shows(sel, c)}>
                  <h3 id={`city-${c}`} className="eyebrow !text-bone">
                    {name} <span className="text-steel">· {list.length}</span>
                  </h3>
                  <ul className="installer-grid">
                    {list.map((i) => (
                      <Card key={i.id} i={i} />
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        </div>

        <p className="mt-10 text-sm text-steel">
          <a href="#contact" className="inline-flex min-h-11 items-center text-bone underline decoration-mustard underline-offset-4 hover:text-mustard">
            Want to become an Armure installer?
          </a>
        </p>
      </div>
    </section>
  )
}
