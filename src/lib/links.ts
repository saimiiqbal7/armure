/**
 * Contact links for installer cards. Phones are stored as written (e.g. "0311-2200767", "051-8911555").
 *   Call:       tel:03112200767
 *   WhatsApp:   https://wa.me/923112200767?text=... (mobile numbers only: they start with 03)
 *   Directions: Google Maps search for "<name>, <address>"
 */

export const WHATSAPP_MESSAGE = 'Hi, I found you on the Armure website and would like a quote for Armure PPF.'

const digits = (phone: string) => phone.replace(/-/g, '').trim()

export const telHref = (phone: string) => `tel:${digits(phone)}`

/** Pakistani mobile numbers start with 03; landlines (e.g. 051-...) get no WhatsApp link. */
export const isMobile = (phone: string) => /^03\d{9}$/.test(digits(phone))

export const whatsappHref = (phone: string) =>
  isMobile(phone) ? `https://wa.me/92${digits(phone).slice(1)}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}` : null

export const directionsHref = (name: string, address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`
