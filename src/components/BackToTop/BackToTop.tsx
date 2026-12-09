import './BackToTopStyles.scss';
import { useEffect, useRef, useState } from 'react';
import { navCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';

/** The button appears once this share of a window has been scrolled. */
const SHOW_AFTER = 0.6;

/**
 * Back to the top of the page. The ring around the arrow fills as the page is
 * read, so it also says how far down the reader is.
 */
export const BackToTop = () => {
  const { locale } = useLanguage();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;

      const root = document.documentElement;
      const distance = root.scrollHeight - window.innerHeight;
      const progress = distance > 0 ? window.scrollY / distance : 0;

      // Straight on the element: scrolling must not re-render anything.
      buttonRef.current?.style.setProperty(
        '--progress',
        Math.min(Math.max(progress, 0), 1).toFixed(4),
      );
      setShown(window.scrollY > window.innerHeight * SHOW_AFTER);
    };
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };
    const observer = new ResizeObserver(schedule);

    schedule();
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <button
      className={shown ? 'back-to-top is-shown' : 'back-to-top'}
      type='button'
      ref={buttonRef}
      aria-label={navCopy.backToTop[locale]}
      // The page decides how to get there: smoothly, or at once with reduced motion.
      onClick={() => window.scrollTo({ top: 0 })}
    >
      <svg viewBox='0 0 54 54' aria-hidden='true'>
        {/* The ring is the edge of the button: nothing of the disc outside it. */}
        <circle className='back-to-top__track' cx='27' cy='27' r='25.75' />
        <circle className='back-to-top__progress' cx='27' cy='27' r='25.75' />
        <path d='M27 35V20M20.5 26.5L27 20l6.5 6.5' />
      </svg>
    </button>
  );
};
