import './NavStyles.scss';
import { useLayoutEffect, useRef, useState } from 'react';
import logo from '../../assets/img/logo.svg';
import { navCopy } from '../../data/copy';
import { sideCopy } from '../../data/sides';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide, type Side } from '../../side/sideContext';
import type { Locale } from '../../types/project';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';
import { Button } from '../Button/Button';

const SIDES: Side[] = ['code', 'beyond'];
const LOCALES: Locale[] = ['es', 'en'];

/**
 * A pair of buttons where one is on. A pill sits under that one and slides to
 * the other when the choice changes; this measures where it has to be.
 */
const usePill = (chosen: string) => {
  const groupRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const place = () => {
      const pressed = group.querySelector<HTMLElement>('[aria-pressed="true"]');

      if (pressed) {
        group.style.setProperty('--pill-x', `${pressed.offsetLeft}px`);
        group.style.setProperty('--pill-width', `${pressed.offsetWidth}px`);
      }
    };
    // Fonts arriving and the menu opening both change the measures.
    const observer = new ResizeObserver(place);

    place();
    observer.observe(group);

    return () => observer.disconnect();
  }, [chosen]);

  return groupRef;
};

export const Nav = () => {
  const { locale, setLocale } = useLanguage();
  const { side, settle } = useSide();
  const [open, setOpen] = useState(false);
  const sidePill = usePill(side);
  const localePill = usePill(locale);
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
        <div
          className='nav__side'
          role='group'
          aria-label={navCopy.side[locale]}
          ref={sidePill}
        >
          {SIDES.map((id) => (
            <button
              key={id}
              type='button'
              aria-pressed={side === id}
              onClick={() => settle(id)}
            >
              {/* The full name where it fits; read out in full everywhere. */}
              <span className='nav__name'>{sideCopy[id].name[locale]}</span>
              <span className='nav__short-name' aria-hidden='true'>
                {sideCopy[id].shortName[locale]}
              </span>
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
              {navCopy.resume[locale]}
              {/* An arrow into a tray: this link downloads a file. */}
              <svg className='nav__download' viewBox='0 0 12 14' aria-hidden='true'>
                <path d='M6 1v8.5M2.5 6L6 9.5 9.5 6' />
                <path d='M1.5 12.5h9' />
              </svg>
            </a>
          </nav>
          <div
            className='nav__lang'
            role='group'
            aria-label={navCopy.language[locale]}
            ref={localePill}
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
          <Button
            className='nav__contact'
            href='#connect'
            size='small'
            onClick={close}
          >
            {navCopy.contact[locale]}
          </Button>
        </div>
      </div>
    </header>
  );
};
