import { useEffect, useState } from 'react'
import { whatsappHref } from '../config/site'
import { WhatsAppIcon } from './Icons'

/** Sticky WhatsApp button, mobile only. Appears once the visitor scrolls past the first screen's CTAs. */
export function WhatsAppFab() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Armure on WhatsApp"
      className={`fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg shadow-black/40 transition-all duration-300 md:hidden ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      tabIndex={show ? 0 : -1}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  )
}
