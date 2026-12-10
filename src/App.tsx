import { About } from './components/About/About';
import { BackToTop } from './components/BackToTop/BackToTop';
import { Contact } from './components/Contact/Contact';
import { Footer } from './components/Footer/Footer';
import { Hero } from './components/Hero/Hero';
import { Nav } from './components/Nav/Nav';
import { Projects } from './components/Projects/Projects';
import { ScrollBar } from './components/ScrollBar/ScrollBar';
import { SideHandle } from './components/SideHandle/SideHandle';
import { Skills } from './components/Skills/Skills';
import { pageCopy } from './data/copy';
import { useLanguage } from './i18n/useLanguage';
import { SideProvider } from './side/SideProvider';

export default function App() {
  const { locale } = useLanguage();

  return (
    <SideProvider>
      <a className='skip-link' href='#content'>
        {pageCopy.skip[locale]}
      </a>
      <Nav />
      <main id='content'>
        <Hero />
        <Projects />
        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
      <BackToTop />
      <SideHandle />
      <ScrollBar />
    </SideProvider>
  );
}
