import './RavennaStyles.scss';
import { lazy, Suspense, useEffect, useState } from 'react';
import catImg from '../../assets/img/header-img.png';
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
  /** The name of the group of buttons that choose a look. */
  pickLabel: string;
  names: Record<Look, string>;
  /** What she says when the drawing is petted. */
  purr: string;
}

/**
 * Ravenna, the cat of the first screen, in three looks that take turns: the
 * drawing, a 3D model and a pixel sprite. Each one comes in its own way and
 * answers to something different: the drawing to a click, the model to the
 * pointer, the sprite to the scroll. The turns wait while she is being
 * looked at closely, and a look can be chosen by hand.
 */
export const Ravenna = ({ label, pickLabel, names, purr }: RavennaProps) => {
  const [look, setLook] = useState<Look>('drawing');
  const [held, setHeld] = useState(false);
  const [petted, setPetted] = useState(0);
  const [solidAsked, setSolidAsked] = useState(false);

  // The model is asked for once the page has settled, not with it.
  useEffect(() => {
    const timer = window.setTimeout(() => setSolidAsked(true), 600);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (held || prefersReducedMotion()) {
      return;
    }

    const turns = window.setInterval(() => {
      if (!document.hidden) {
        setLook((now) => LOOKS[(LOOKS.indexOf(now) + 1) % LOOKS.length]);
      }
    }, TURN_MS);

    return () => window.clearInterval(turns);
  }, [held]);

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
        onClick={() => look === 'drawing' && setPetted((times) => times + 1)}
      >
        <div className='ravenna__layer ravenna__layer--drawing'>
          {/* A new key on every pet: the wiggle plays again. */}
          <img
            key={petted}
            className={petted ? 'is-petted' : undefined}
            src={catImg}
            alt=''
          />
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
        <div className='ravenna__layer ravenna__layer--solid'>
          {solidAsked && (
            <Suspense fallback={null}>
              <RavennaSolid active={look === 'solid'} />
            </Suspense>
          )}
        </div>
        <div className='ravenna__layer ravenna__layer--pixel'>
          <RavennaPixel />
        </div>
      </div>
      <div className='ravenna__looks' role='group' aria-label={pickLabel}>
        {LOOKS.map((id) => (
          <button
            key={id}
            type='button'
            aria-pressed={look === id}
            onClick={() => setLook(id)}
          >
            {names[id]}
          </button>
        ))}
      </div>
    </div>
  );
};
