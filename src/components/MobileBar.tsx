import { useEffect, useState, type MouseEvent } from 'react'
import { whatsappHref } from '../config/site'
import { prefersReducedMotion } from '../lib/device'
import { WhatsAppIcon } from './Icons'

/**
 * Phone-only bottom action bar: Find an installer (the main goal on a phone) and WhatsApp. Appears once the hero's
 * scroll story is over (the hero has its own buttons) and slides away while the Installers section fills the
 * screen, where it would only repeat itself. Replaces the old floating WhatsApp bubble, which sat on top of content.
 */
export function MobileBar() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('home')
      const inst = document.getElementById('installers')
      const past = hero ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.5 : window.scrollY > window.innerHeight
      const r = inst?.getBoundingClientRect()
      const atInstallers = !!r && r.top < window.innerHeight * 0.4 && r.bottom > window.innerHeight * 0.6
      setShow(past && !atInstallers)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const toInstallers = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('installers')
    if (!el) return
    e.preventDefault()
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <nav className="mobile-bar" data-show={show} aria-label="Quick actions" aria-hidden={!show}>
      <a href="#installers" className="mobile-bar__primary" onClick={toInstallers} tabIndex={show ? 0 : -1}>
        Find an installer
      </a>
      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mobile-bar__wa" aria-label="Chat with Armure on WhatsApp" tabIndex={show ? 0 : -1}>
        <WhatsAppIcon className="h-5 w-5" /> WhatsApp
      </a>
    </nav>
  )
}
