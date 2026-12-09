import './NavStyles.scss';
import { useState } from 'react';
import logo from '../../assets/img/logo.svg';
import { navCopy } from '../../data/copy';
import { sideCopy } from '../../data/sides';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide, type Side } from '../../side/sideContext';
import type { Locale } from '../../types/project';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';

const SIDES: Side[] = ['code', 'beyond'];
const LOCALES: Locale[] = ['es', 'en'];

export const Nav = () => {
  const { locale, setLocale } = useLanguage();
  const { side, settle } = useSide();
  const [open, setOpen] = useState(false);
  // The URL stays stable because it is linked from outside the site; the
  // download attribute gives the saved file a readable name.
  const cvFile =
    locale === 'es' ? 'cv-es-angela-curzi.pdf' : 'cv-en-angela-curzi.pdf';
  const cvDownloadName =
    locale === 'es' ? 'Angela-Curzi-CV-ES.pdf' : 'Angela-Curzi-CV-EN.pdf';
  const close = () => setOpen(false);

  return (
    <header className={`nav${open ? ' is-open' : ''}`}>
      <div className='nav__bar'>
        <a
          className='nav__logo'
          href='#home'
          aria-label={navCopy.home[locale]}
          onClick={close}
        >
          <img src={logo} alt='' />
        </a>
        <div className='nav__side' role='group' aria-label={navCopy.side[locale]}>
          {SIDES.map((id) => (
            <button
              key={id}
              type='button'
              aria-pressed={side === id}
              onClick={() => settle(id)}
            >
              {sideCopy[id].name}
            </button>
          ))}
        </div>
        <button
          className='nav__menu'
          type='button'
          aria-expanded={open}
          aria-controls='nav-panel'
          onClick={() => setOpen((value) => !value)}
        >
          {navCopy.menu[locale]}
        </button>
        <div className='nav__panel' id='nav-panel'>
          <nav className='nav__links' aria-label={navCopy.links[locale]}>
            <a href='#projects' onClick={close}>
              {navCopy.projects[locale]}
            </a>
            <a href='#skills' onClick={close}>
              {navCopy.skills[locale]}
            </a>
            <a href='#about' onClick={close}>
              {navCopy.about[locale]}
            </a>
            <a
              href={resolvePublicAsset(`cvs/${cvFile}`)}
              download={cvDownloadName}
              onClick={close}
            >
              {navCopy.resume[locale]} ↓
            </a>
          </nav>
          <div
            className='nav__lang'
            role='group'
            aria-label={navCopy.language[locale]}
          >
            {LOCALES.map((id) => (
              <button
                key={id}
                type='button'
                aria-pressed={locale === id}
                lang={id}
                onClick={() => setLocale(id)}
              >
                {id.toUpperCase()}
              </button>
            ))}
          </div>
          <a className='nav__contact' href='#connect' onClick={close}>
            {navCopy.contact[locale]}
          </a>
        </div>
      </div>
    </header>
  );
};
