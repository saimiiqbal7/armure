import { site, whatsappHref } from '../config/site'
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from '../components/Icons'

export function Footer() {
  // Social links are placeholders: set the real URLs in src/config/site.ts
  const social = [
    { label: 'Facebook', href: site.social.facebook, Icon: FacebookIcon },
    { label: 'WhatsApp', href: whatsappHref, Icon: WhatsAppIcon },
    { label: 'Instagram', href: site.social.instagram, Icon: InstagramIcon },
  ]
  return (
    <footer className="border-t border-bone/8 bg-night pb-24 pt-8 md:pb-8">
      <div className="container-x flex flex-col-reverse items-center justify-between gap-5 sm:flex-row">
        <div className="text-center sm:text-left">
          <p className="text-center text-sm text-steel sm:text-left">
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
          {/* Required attribution for the hero's 3D car (CC BY 4.0). Keep while the model is used. */}
          <p className="mt-1 text-center text-xs text-steel/80 sm:text-left">
            3D car model:{' '}
            <a
              href="https://sketchfab.com/3d-models/mercedes-benz-300-sl-gullwing-505241c829c540a4921533000736904e"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-2 underline underline-offset-2 hover:text-bone"
            >
              "Mercedes-Benz 300 SL Gullwing"
            </a>{' '}
            by Lexyc16, licensed under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="inline-block py-2 underline underline-offset-2 hover:text-bone">
              CC BY 4.0
            </a>
          </p>
        </div>
        <ul className="flex gap-2">
          {social.map(({ label, href, Icon }) => (
            <li key={label}>
              <a
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-bone/15 transition-colors hover:border-mustard hover:text-mustard"
              >
                <Icon className="h-5 w-5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
