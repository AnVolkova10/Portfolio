import './RavennaStyles.scss';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { LOOKS, type Look } from './looks';
import { RavennaPixel } from './RavennaPixel';

// Her 3D look brings a library with it: it is fetched apart, after the page.
const RavennaSolid = lazy(() => import('./RavennaSolid'));

/** How long each look stays before the next one comes. */
const TURN_MS = 3000;

interface RavennaProps {
  /** Who she is, for whoever cannot see her. */
  label: string;
  /** What she says when she is petted. */
  purr: string;
}

/**
 * Ravenna, the cat of the first screen, in looks that take turns: a pixel
 * sprite and a 3D model. Each one comes in its own way and answers to
 * something different: the sprite to the scroll, the model to the pointer.
 * Both can be petted. The turns wait while the pointer is on her, so there
 * is time to play with each one.
 */
export const Ravenna = ({ label, purr }: RavennaProps) => {
  const [look, setLook] = useState<Look>('pixel');
  const [held, setHeld] = useState(false);
  const [petted, setPetted] = useState(0);
  const [solidAsked, setSolidAsked] = useState(false);
  // The model takes a moment to arrive, and some devices cannot draw it:
  // until it is there, its turn is skipped.
  const [solidDrawn, setSolidDrawn] = useState(false);
  const petRef = useRef<HTMLDivElement>(null);

  // The model is asked for once the page has settled, not with it; and not
  // at all where less motion was asked for: there the looks take no turns.
  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }

    const timer = window.setTimeout(() => setSolidAsked(true), 600);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (held || prefersReducedMotion()) {
      return;
    }

    const turns = window.setInterval(() => {
      if (document.hidden) {
        return;
      }

      setLook((now) => {
        const next = LOOKS[(LOOKS.indexOf(now) + 1) % LOOKS.length];

        return next === 'solid' && !solidDrawn ? now : next;
      });
    }, TURN_MS);

    return () => window.clearInterval(turns);
  }, [held, solidDrawn]);

  const pet = useCallback(() => {
    setPetted((times) => times + 1);

    if (!prefersReducedMotion()) {
      // She leans into the hand. Not every browser can play it: no harm.
      petRef.current?.animate?.(
        [
          { transform: 'rotate(0) scale(1)' },
          { transform: 'rotate(-3deg) scale(1.03)' },
          { transform: 'rotate(2deg) scale(1.01)' },
          { transform: 'rotate(0) scale(1)' },
        ],
        { duration: 600, easing: 'ease-out' },
      );
    }
  }, []);

  return (
    <div
      className='ravenna'
      data-look={look}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        className='ravenna__stage'
        role='img'
        aria-label={label}
        onClick={pet}
      >
        <div className='ravenna__pet' ref={petRef}>
          <div className='ravenna__layer ravenna__layer--pixel'>
            <RavennaPixel petted={petted} />
          </div>
          <div className='ravenna__layer ravenna__layer--solid'>
            {solidAsked && (
              <Suspense fallback={null}>
                <RavennaSolid
                  active={look === 'solid'}
                  petted={petted}
                  onSettled={setSolidDrawn}
                />
              </Suspense>
            )}
          </div>
        </div>
        {petted > 0 && (
          <span
            className='ravenna__purr'
            key={`purr-${petted}`}
            aria-hidden='true'
          >
            {purr}
          </span>
        )}
      </div>
    </div>
  );
};
