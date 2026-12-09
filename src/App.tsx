import { NavBar } from './components/NavBar/NavBar'
import { Hero } from './components/Hero/Hero'
import { Pair } from './components/Pair/Pair'
import { SideHandle } from './components/SideHandle/SideHandle'
import { Contact } from './components/Contact/Contact'
import { Footer } from './components/Footer/Footer'
import { SideProvider } from './side/SideProvider'
import 'bootstrap/dist/css/bootstrap.min.css'

// Scaffolding for the full-page test: two sections whose sides differ in height.
const Ruler = ({ label, height }: { label: string; height: number }) => (
  <div data-ruler={label} style={{ height, position: 'relative' }}>
    {Array.from({ length: Math.floor(height / 200) }, (_, index) => (
      <p
        key={index}
        style={{ position: 'absolute', top: index * 200 + 20, left: 60, font: '700 28px monospace' }}
      >
        {label} · {index * 200}px
      </p>
    ))}
  </div>
)

export default function App() {
  return (
    <SideProvider>
      <div className='App'>
        <NavBar />
        <Hero />
        <Pair
          id='test-a'
          code={<Ruler label='A code' height={2400} />}
          beyond={<Ruler label='A beyond' height={800} />}
        />
        <Pair
          id='test-b'
          code={<Ruler label='B code' height={600} />}
          beyond={<Ruler label='B beyond' height={1800} />}
        />
        <Contact />
        <Footer />
        <SideHandle />
      </div>
    </SideProvider>
  )
}
