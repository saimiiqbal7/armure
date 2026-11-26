/**
 * Site-wide settings. Everything marked ASSUMPTION is waiting on client confirmation;
 * change it here and the whole site updates.
 */
export const site = {
  name: 'Armure',
  tagline: 'The Ultimate Protection',
  url: 'https://armureppf.com',

  // ASSUMPTION: audience is car owners first, installers second.
  audience: 'owners' as 'owners' | 'installers',

  contact: {
    // ASSUMPTION: confirm contact details with the client.
    phoneDisplay: '+1 (217) 269-9836',
    phoneHref: 'tel:+12172699836',
    email: 'info@armureppf.com',
    addressLines: ['2501 Chatham Road #5401', 'Springfield, IL 62704', 'USA'],
    // WhatsApp number in international format, digits only.
    whatsapp: '12172699836',
    whatsappMessage: "Hi Armure, I'd like to ask about paint protection film.",
  },

  // ASSUMPTION: primary CTA is "Find an installer"; secondary is quote form + WhatsApp.
  cta: {
    primary: { label: 'Find an installer', href: '#installers' },
    secondary: { label: 'Get a quote', href: '#contact' },
  },

  social: {
    // TODO: replace with the real profile URLs.
    facebook: 'https://www.facebook.com/',
    instagram: 'https://www.instagram.com/',
  },

  // TODO: link to the full warranty terms (PDF or page) when available.
  warrantyTermsUrl: '#',
} as const

export const whatsappHref = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(
  site.contact.whatsappMessage,
)}`

/** Main navigation. "Products" opens a dropdown of the seven films (built from data/films.ts). */
export const nav = [
  { label: 'Home', href: '#home' },
  { label: 'Products', href: '#products', dropdown: true },
  { label: 'Podcast', href: '#podcast' },
  { label: 'Warranty', href: '#warranty' },
  { label: 'Installers', href: '#installers' },
] as const

export const contactNav = { label: 'Contact Us', href: '#contact' }
