import { useState, type FormEvent } from 'react'
import { films } from '../data/films'
import { site } from '../config/site'

export type QuoteRequest = {
  name: string
  phone: string
  email: string
  car: string
  film: string
  message: string
}

/**
 * SUBMIT HANDLER STUB. Front-end only for now; nothing is sent anywhere.
 * Replace the body with a real call (Formspree, Netlify Forms, or your own endpoint), e.g.:
 *   await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
 */
async function submitContact(data: QuoteRequest): Promise<void> {
  console.info('[contact] submit stub, not sent anywhere yet:', data)
  await new Promise((r) => setTimeout(r, 600))
}

type Status = 'idle' | 'sending' | 'sent' | 'error'

export function Contact() {
  const [status, setStatus] = useState<Status>('idle')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as unknown as QuoteRequest
    setStatus('sending')
    try {
      await submitContact(data)
      setStatus('sent')
      form.reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-heading" className="section" data-scene="contact" data-veil="0.6">
      <div className="container-x">
        <div className="flex items-center gap-5 md:gap-8" data-reveal>
          <span className="h-px flex-1 bg-bone/20" aria-hidden="true" />
          <h2 id="contact-heading" className="heading shrink-0">
            Contact us
          </h2>
          <span className="h-px flex-1 bg-bone/20" aria-hidden="true" />
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div data-reveal>
            <dl className="space-y-6 text-[1.0625rem]">
              <div>
                <dt className="eyebrow">Phone</dt>
                <dd className="mt-1 select-text">
                  <a href={site.contact.phoneHref} className="hover:text-mustard">
                    {site.contact.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Email</dt>
                <dd className="mt-1 select-text">
                  <a href={`mailto:${site.contact.email}`} className="hover:text-mustard">
                    {site.contact.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Address</dt>
                <dd className="mt-1 select-text not-italic">
                  {site.contact.addressLines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <p className="mt-10 inline-block rounded-xl border border-mustard/70 px-5 py-3 font-display text-sm uppercase md:text-base">
              {site.name} <span className="px-1.5 text-mustard">|</span> {site.tagline}
            </p>
          </div>

          <form className="card grid gap-5 p-6 sm:grid-cols-2 md:p-8" onSubmit={onSubmit} data-reveal>
            <div className="field">
              <label htmlFor="c-name">Name</label>
              <input id="c-name" name="name" className="input" required autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="c-phone">Phone</label>
              <input id="c-phone" name="phone" type="tel" className="input" required autoComplete="tel" inputMode="tel" />
            </div>
            <div className="field sm:col-span-2">
              <label htmlFor="c-email">Email</label>
              <input id="c-email" name="email" type="email" className="input" required autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="c-car">Car make and model</label>
              <input id="c-car" name="car" className="input" placeholder="e.g. Tesla Model 3" required />
            </div>
            <div className="field">
              <label htmlFor="c-film">Film of interest</label>
              <select id="c-film" name="film" className="input" defaultValue="">
                <option value="">Not sure yet</option>
                {films.map((f) => (
                  <option key={f.id} value={f.name}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field sm:col-span-2">
              <label htmlFor="c-message">Message</label>
              <textarea id="c-message" name="message" rows={4} className="input" placeholder="Full front, full body, any questions..." />
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Send message'}
              </button>
              <p role="status" className="text-sm text-steel">
                {status === 'sent' && 'Thanks. We will be in touch within one working day.'}
                {status === 'error' && 'Something went wrong. Please call or WhatsApp us.'}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
