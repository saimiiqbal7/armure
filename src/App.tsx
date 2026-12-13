import { Hero } from './hero/Hero'
import { Stage } from './hero/Stage'
import { Header } from './sections/Header'
import { About } from './sections/About'
import { Podcast } from './sections/Podcast'
import { Partners } from './sections/Partners'
import { Products } from './sections/Products'
import { Warranty } from './sections/Warranty'
import { FindInstaller } from './sections/FindInstaller'
import { CarMoment } from './sections/CarMoment'
import { Contact } from './sections/Contact'
import { Footer } from './sections/Footer'
import { WhatsAppFab } from './components/WhatsAppFab'
import { useReveal } from './lib/reveal'

export default function App() {
  useReveal()
  return (
    <>
      <a href="#main" className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">
        Skip to content
      </a>
      <Header />
      <Stage />
      <main id="main">
        <Hero />
        <Podcast />
        <About />
        <Partners />
        <Products />
        <Warranty />
        <FindInstaller />
        <CarMoment />
        <Contact />
      </main>
      <Footer />
      <WhatsAppFab />
    </>
  )
}
