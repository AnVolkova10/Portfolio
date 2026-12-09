import { About } from './components/About/About'
import { Contact } from './components/Contact/Contact'
import { Footer } from './components/Footer/Footer'
import { Hero } from './components/Hero/Hero'
import { Nav } from './components/Nav/Nav'
import { Projects } from './components/Projects/Projects'
import { SideHandle } from './components/SideHandle/SideHandle'
import { Skills } from './components/Skills/Skills'
import { SideProvider } from './side/SideProvider'
import 'bootstrap/dist/css/bootstrap.min.css'

export default function App() {
  return (
    <SideProvider>
      <Nav />
      <main id='content'>
        <Hero />
        <Projects />
        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
      <SideHandle />
    </SideProvider>
  )
}
