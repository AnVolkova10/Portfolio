import { NavBar } from './components/NavBar/NavBar'
import { FacetHero } from './components/FacetHero/FacetHero'
import { Skills } from './components/Skills/Skills'
import { Projects } from './components/Projects/Projects'
import { Contact } from './components/Contact/Contact'
import { Footer } from './components/Footer/Footer'
import 'bootstrap/dist/css/bootstrap.min.css'

export default function App() {
  return (
    <div className='App'>
      <NavBar />
      <FacetHero />
      <Skills />
      <Projects />
      <Contact />
      <Footer />
    </div>
  )
}
