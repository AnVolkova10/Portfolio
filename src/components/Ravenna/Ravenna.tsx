import './RavennaStyles.scss';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { LOOKS, type LateLook, type Look } from './looks';
import { playPurr } from './purr';
import { RavennaPixel } from './RavennaPixel';

// The looks made from her 3D model bring a library with them: they are
// fetched apart, after the page.
const RavennaSolid = lazy(() => import('./RavennaSolid'));
const RavennaParticles = lazy(() => import('./RavennaParticles'));
const RavennaCode = lazy(() => import('./RavennaCode'));

/** How long each look stays before the next one comes. */
const TURN_MS = 2000;
/** How long she stays after a key, while someone types her letters. */
const PLAY_MS = 4000;

const NONE_DRAWN: Record<LateLook, boolean> = {
  solid: false,
  particles: false,
  code: false,
};

interface RavennaProps {
  /** Who she is, for whoever cannot see her. */
  label: string;
  /** What invites to type on the look that is written in code. */
  typeHint: string;
  /** Whether the page is showing its other side, where she is not seen. */
  away?: boolean;
}

/**
 * Ravenna, the cat of the first screen, in looks that take turns: a pixel
 * sprite, a 3D model, a cloud of points of light and a drawing in letters.
 * Each one comes in its own way and answers to something different: the
 * sprite to the scroll, the model to the pointer, the cloud to the pointer
 * going through it, the letters to the keyboard. All can be petted, and
 * purr. The turns wait while the pointer is on her, so there is time to
 * play with each one.
 */
export const Ravenna = ({ label, typeHint, away = false }: RavennaProps) => {
  const [look, setLook] = useState<Look>('pixel');
  const [held, setHeld] = useState(false);
  const [petted, setPetted] = useState(0);
  const [asked, setAsked] = useState(false);
  // The late looks take a moment to arrive, and some devices cannot draw
  // them: until one is there, its turn is skipped.
  const [drawn, setDrawn] = useState(NONE_DRAWN);
  // Scrolled out of the page, or behind the other side, she rests: nothing
  // is drawn and no turn passes.
  const [onPage, setOnPage] = useState(true);
  const seen = onPage && !away;
  const rootRef = useRef<HTMLDivElement>(null);
  const petRef = useRef<HTMLDivElement>(null);
  const playedAt = useRef(-Infinity);

  useEffect(() => {
    const root = rootRef.current;

    if (!root || !('IntersectionObserver' in window)) {
      return;
    }

    const watcher = new IntersectionObserver(([entry]) =>
      setOnPage(entry.isIntersecting),
    );

    watcher.observe(root);

    return () => watcher.disconnect();
  }, []);

  // The late looks are asked for once the page has settled, not with it;
  // and not at all where less motion was asked for: there she takes no turns.
  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }

    const timer = window.setTimeout(() => setAsked(true), 600);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (held || !seen || prefersReducedMotion()) {
      return;
    }

    const turns = window.setInterval(() => {
      // Not behind another tab, and not while someone is typing on her.
      if (document.hidden || performance.now() - playedAt.current < PLAY_MS) {
        return;
      }

      setLook((now) => {
        const from = LOOKS.indexOf(now);
        const after = LOOKS.map(
          (_, step) => LOOKS[(from + 1 + step) % LOOKS.length],
        );

        return after.find((next) => next === 'pixel' || drawn[next]) ?? 'pixel';
      });
    }, TURN_MS);

    return () => window.clearInterval(turns);
  }, [held, seen, drawn]);

  const settled = useMemo(() => {
    const tell = (late: LateLook) => (isDrawn: boolean) =>
      setDrawn((before) => ({ ...before, [late]: isDrawn }));

    return {
      solid: tell('solid'),
      particles: tell('particles'),
      code: tell('code'),
    };
  }, []);

  const play = useCallback(() => {
    playedAt.current = performance.now();
  }, []);

  const pet = useCallback(() => {
    setPetted((times) => times + 1);
    playPurr();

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
      ref={rootRef}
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
          {asked && (
            <Suspense fallback={null}>
              <div className='ravenna__layer ravenna__layer--solid'>
                <RavennaSolid
                  active={seen && look === 'solid'}
                  petted={petted}
                  onSettled={settled.solid}
                />
              </div>
              <div className='ravenna__layer ravenna__layer--particles'>
                <RavennaParticles
                  active={seen && look === 'particles'}
                  petted={petted}
                  onSettled={settled.particles}
                />
              </div>
              <div className='ravenna__layer ravenna__layer--code'>
                <RavennaCode
                  active={seen && look === 'code'}
                  petted={petted}
                  onSettled={settled.code}
                  hint={typeHint}
                  onPlay={play}
                />
              </div>
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
};
