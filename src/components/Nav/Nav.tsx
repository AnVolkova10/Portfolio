import './NavStyles.scss';
import { useEffect, useState } from 'react';
import logo from '../../assets/img/logo.svg';
import { navCopy } from '../../data/copy';
import { sideCopy } from '../../data/sides';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide, type Side } from '../../side/sideContext';
import type { Locale } from '../../types/project';
import { track } from '../../utils/analytics';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';
import { Button } from '../Button/Button';
import { Segmented } from '../Segmented/Segmented';

const SIDES: Side[] = ['code', 'beyond'];
const LOCALES: Locale[] = ['es', 'en'];

/** Below this width the full names of the sides do not fit in the bar. */
const TIGHT = '(max-width: 1180px)';

export const Nav = () => {
  const { locale, setLocale } = useLanguage();
  const { side, settle } = useSide();
  const [open, setOpen] = useState(false);
  const tight = useMediaQuery(TIGHT);
  // The URL stays stable because it is linked from outside the site; the
  // download attribute gives the saved file a readable name.
  const cvFile =
    locale === 'es' ? 'cv-es-angela-curzi.pdf' : 'cv-en-angela-curzi.pdf';
  const cvDownloadName =
    locale === 'es' ? 'Angela-Curzi-CV-ES.pdf' : 'Angela-Curzi-CV-EN.pdf';
  const close = () => setOpen(false);

  // Escape closes the menu, like it closes anything that was opened.
  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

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
        <Segmented
          className='nav__side'
          label={navCopy.side[locale]}
          options={SIDES.map((id) => ({
            id,
            // The short name where the bar is tight; the full one is read out.
            label: sideCopy[id][tight ? 'shortName' : 'name'][locale],
            name: sideCopy[id].name[locale],
          }))}
          value={side}
          onChange={settle}
        />
        <button
          className='nav__menu'
          type='button'
          aria-expanded={open}
          aria-controls='nav-panel'
          onClick={() => setOpen((value) => !value)}
        >
          {navCopy[open ? 'closeMenu' : 'menu'][locale]}
        </button>
        <div className='nav__panel' id='nav-panel'>
          {/* On a narrow page this is what unrolls under the bar. */}
          <div className='nav__sheet'>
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
                onClick={() => {
                  close();
                  track('resume_download', {
                    content_type: 'resume',
                    content_id: locale,
                  });
                }}
              >
                {navCopy.resume[locale]}
                {/* An arrow into a tray: this link downloads a file. */}
                <svg
                  className='nav__download'
                  viewBox='0 0 12 14'
                  aria-hidden='true'
                >
                  <path d='M6 1v8.5M2.5 6L6 9.5 9.5 6' />
                  <path d='M1.5 12.5h9' />
                </svg>
              </a>
            </nav>
            <Segmented
              className='nav__lang'
              label={navCopy.language[locale]}
              options={LOCALES.map((id) => ({
                id,
                label: id.toUpperCase(),
                lang: id,
              }))}
              value={locale}
              onChange={(next) => {
                setLocale(next);
                track('language_switch', {
                  content_type: 'language',
                  content_id: next,
                });
              }}
            />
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
      </div>
    </header>
  );
};
