import { useEffect, useRef, useState } from 'react'
import { contactNav, nav, site } from '../config/site'
import { films } from '../data/films'
import { Logo } from '../components/Logo'

const Chevron = ({ open }: { open: boolean }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`}>
    <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

export function Header() {
  const [open, setOpen] = useState(false) // mobile menu
  const [products, setProducts] = useState(false) // desktop dropdown
  const [scrolled, setScrolled] = useState(false)
  const dropRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Mobile menu: covers the screen, locks the page behind it, closes on Escape or when the screen gets wide.
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const wide = window.matchMedia('(min-width: 1024px)')
    const onWide = () => wide.matches && setOpen(false)
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      root.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open])

  // Close the dropdown on outside click / Escape.
  useEffect(() => {
    if (!products) return
    const onDown = (e: PointerEvent) => {
      if (!dropRef.current?.contains(e.target as Node)) setProducts(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setProducts(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [products])

  const solid = scrolled || open

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        solid ? 'border-b border-bone/8 bg-navy/95 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <div className="container-x flex h-[4.5rem] items-center justify-between gap-6">
        <a href="#home" className="flex shrink-0 items-center" aria-label={`${site.name} home`}>
          <Logo height={46} eager />
        </a>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[0.8125rem] font-semibold uppercase tracking-[0.06em]">
            {nav.map((n) =>
              'dropdown' in n ? (
                <li
                  key={n.href}
                  ref={dropRef}
                  className="relative"
                  onMouseEnter={() => setProducts(true)}
                  onMouseLeave={() => setProducts(false)}
                >
                  <button
                    type="button"
                    className="flex items-center gap-1.5 py-2 uppercase transition-colors hover:text-mustard"
                    aria-expanded={products}
                    aria-controls="products-menu"
                    onClick={() => setProducts((v) => !v)}
                  >
                    {n.label} <Chevron open={products} />
                  </button>
                  <ul
                    id="products-menu"
                    className={`absolute left-1/2 top-full w-56 -translate-x-1/2 overflow-hidden rounded-xl border border-bone/10 bg-navy py-2 shadow-2xl shadow-black/50 transition-all ${
                      products ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
                    }`}
                  >
                    {films.map((f) => (
                      <li key={f.id}>
                        <a
                          href={`#product-${f.id}`}
                          className="block px-5 py-2.5 normal-case tracking-normal text-bone/85 transition-colors hover:bg-bone/5 hover:text-mustard"
                          onClick={() => setProducts(false)}
                        >
                          {f.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={n.href}>
                  <a href={n.href} className="py-2 transition-colors hover:text-mustard">
                    {n.label}
                  </a>
                </li>
              ),
            )}
            <li>
              <a href={contactNav.href} className="btn btn-primary">
                {contactNav.label}
              </a>
            </li>
          </ul>
        </nav>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-bone/20 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      <nav id="mobile-nav" aria-label="Mobile" className={`h-[calc(100svh-4.5rem)] overflow-y-auto overscroll-contain bg-navy lg:hidden ${open ? 'block' : 'hidden'}`}>
        <ul className="container-x flex flex-col pb-6 text-lg font-semibold">
          {nav.map((n) => (
            <li key={n.href} className="border-b border-bone/8">
              <a href={n.href} className="block py-3.5" onClick={() => setOpen(false)}>
                {n.label}
              </a>
              {'dropdown' in n && (
                <ul className="grid grid-cols-2 gap-x-4 pb-3 text-[0.9375rem] font-normal text-bone/80">
                  {films.map((f) => (
                    <li key={f.id}>
                      <a href={`#product-${f.id}`} className="block py-2.5" onClick={() => setOpen(false)}>
                        {f.name}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li className="pt-5">
            <a href={contactNav.href} className="btn btn-primary w-full" onClick={() => setOpen(false)}>
              {contactNav.label}
            </a>
          </li>
        </ul>
      </nav>
    </header>
  )
}
