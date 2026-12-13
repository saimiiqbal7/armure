/**
 * npm run test:links
 * Checks every installer's contact links: tel:, WhatsApp (mobiles only) and Google Maps directions.
 * Exits non-zero on any failure.
 */
import { installers, cities } from '../src/data/installers'
import { WHATSAPP_MESSAGE, directionsHref, telHref, whatsappHref } from '../src/lib/links'

const fails: string[] = []
const check = (ok: boolean, what: string) => {
  if (!ok) fails.push(what)
}

check(installers.length === 30, `expected 30 installers, found ${installers.length}`)
check(new Set(installers.map((i) => i.id)).size === installers.length, 'installer ids are not unique')
check(cities.length === 8, `expected 8 cities, found ${cities.length}`)

let whatsapp = 0
let landlines = 0
for (const i of installers) {
  check(cities.some((c) => c.id === i.city), `${i.id}: unknown city ${i.city}`)
  for (const phone of i.phones) {
    const digits = phone.replace(/-/g, '')
    check(/^0\d{9,10}$/.test(digits), `${i.id}: phone "${phone}" is not a Pakistani number`)

    // tel: the number with dashes stripped
    const tel = telHref(phone)
    check(tel === `tel:${digits}` && /^tel:0\d{9,10}$/.test(tel), `${i.id}: bad tel link ${tel}`)

    // WhatsApp: mobiles (03...) only, as wa.me/92 + number without the leading 0, with the quote message
    const wa = whatsappHref(phone)
    if (digits.startsWith('03')) {
      whatsapp++
      const want = `https://wa.me/92${digits.slice(1)}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`
      check(wa === want, `${i.id}: bad WhatsApp link ${wa}`)
      check(!!wa && /^https:\/\/wa\.me\/923\d{9}\?text=/.test(wa), `${i.id}: WhatsApp number malformed ${wa}`)
    } else {
      landlines++
      check(wa === null, `${i.id}: landline ${phone} must not have a WhatsApp link`)
    }
  }

  // Directions: Google Maps search for "<name>, <address>", round-trips exactly
  const maps = directionsHref(i.name, i.address)
  const prefix = 'https://www.google.com/maps/search/?api=1&query='
  check(maps.startsWith(prefix), `${i.id}: bad Maps link ${maps}`)
  check(decodeURIComponent(maps.slice(prefix.length)) === `${i.name}, ${i.address}`, `${i.id}: Maps query does not round-trip`)
  check(!/[\s,&#?]/.test(maps.slice(prefix.length)), `${i.id}: Maps query not fully encoded`)
}

if (fails.length) {
  console.error(`✗ ${fails.length} link problem(s):\n  ${fails.join('\n  ')}`)
  process.exit(1)
}
console.log(`✓ ${installers.length} installers: tel links OK, ${whatsapp} WhatsApp links OK, ${landlines} landline(s) without WhatsApp, Maps links OK`)
