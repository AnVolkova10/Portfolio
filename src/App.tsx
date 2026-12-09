import { Nav } from './components/Nav/Nav'
import { Hero } from './components/Hero/Hero'
import { Projects } from './components/Projects/Projects'
import { SideHandle } from './components/SideHandle/SideHandle'
import { Contact } from './components/Contact/Contact'
import { Footer } from './components/Footer/Footer'
import { SideProvider } from './side/SideProvider'
import 'bootstrap/dist/css/bootstrap.min.css'

export default function App() {
  return (
    <SideProvider>
      <div className='App'>
        <Nav />
        <main>
          <Hero />
          <Projects />
        </main>
        <Contact />
        <Footer />
        <SideHandle />
      </div>
    </SideProvider>
  )
}
