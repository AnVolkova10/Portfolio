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
import type { Locale } from '../../types/project';
import { track } from '../../utils/analytics';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import {
  drawNext,
  isStudioLook,
  layerOf,
  LOOKS,
  shuffled,
  type LateLook,
  type Look,
} from './looks';
import { PET_MOVES } from './petMoves';
import { playPurr } from './purr';
import { RavennaPixel } from './RavennaPixel';

// The looks made from her 3D model bring a library with them: they are
// fetched apart, after the page.
const RavennaParticles = lazy(() => import('./RavennaParticles'));
const RavennaCode = lazy(() => import('./RavennaCode'));
const RavennaStudio = lazy(() => import('./RavennaStudio'));

/** How long each look stays before the next one comes. */
const TURN_MS = 2000;
/** How long she stays after a key, while someone types her letters. */
const PLAY_MS = 4000;
/** How many turns a look that is not ready is waited for. */
const PATIENCE = 3;

interface RavennaProps {
  /** Who she is, for whoever cannot see her. */
  label: string;
  /** What invites to type on the look that is written in code. */
  typeHint: string;
  /** The language of what some of her looks have written on them. */
  locale: Locale;
  /** Whether the page is showing its other side, where she is not seen. */
  away?: boolean;
}

/**
 * Ravenna, the cat of the first screen, in many looks that take turns. A
 * pixel sprite holds her place while the page loads; the others come in an
 * order drawn from a hat on every visit, and none comes back until all have
 * had their turn: a cloud of points of light, a drawing in letters and all
 * that her studio makes from her 3D model. Each comes in its own way and
 * hides its own game.
 * All can be petted, and purr. The turns wait while the pointer is on her,
 * so there is time to play with each one.
 */
export const Ravenna = ({
  label,
  typeHint,
  locale,
  away = false,
}: RavennaProps) => {
  const [look, setLook] = useState<Look>('pixel');
  // The look whose turn is coming: it is got ready while this one shows.
  const [next, setNext] = useState<Look | null>(null);
  const [held, setHeld] = useState(false);
  const [petted, setPetted] = useState(0);
  const [asked, setAsked] = useState(false);
  // Scrolled out of the page, or behind the other side, she rests: nothing
  // is drawn and no turn passes.
  const [onPage, setOnPage] = useState(true);
  const seen = onPage && !away;
  const rootRef = useRef<HTMLDivElement>(null);
  const petRef = useRef<HTMLDivElement>(null);
  const playedAt = useRef(-Infinity);
  // The late looks take a moment to arrive, and some devices cannot draw
  // them: what is known of each.
  const ready = useRef<Partial<Record<LateLook, boolean>>>({});
  const hat = useRef<Look[]>([]);
  const waited = useRef(0);
  // The same as `look`, for what is decided before the page has drawn it.
  const shown = useRef<Look>('pixel');
  // Until her first look after the sprite has come.
  const opening = useRef(true);
  // The same as `next`, for those that speak before the page has drawn it.
  const coming = useRef<Look | null>(null);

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

  /** Picks who comes after a look: any that is not known to be missing. */
  const pick = useCallback(
    (after: Look): Look =>
      drawNext(
        hat.current,
        after,
        (one) => one !== 'pixel' && ready.current[one] === false,
      ),
    [],
  );

  /** Says whose turn is coming. */
  const queue = useCallback((one: Look) => {
    coming.current = one;
    setNext(one);
  }, []);
  /** Puts a look on show, and draws who comes after it. */
  const put = useCallback(
    (one: Look) => {
      opening.current = false;
      shown.current = one;
      setLook(one);
      queue(pick(one));
    },
    [pick, queue],
  );

  // The late looks are asked for once the page has settled, not with it;
  // and not at all where less motion was asked for: there she takes no turns.
  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }

    const timer = window.setTimeout(() => {
      // The sprite has had its turn of the first round: she opened it.
      hat.current = shuffled(LOOKS).filter((one) => one !== 'pixel');
      setAsked(true);
      queue(pick('pixel'));
    }, 600);

    return () => window.clearTimeout(timer);
  }, [pick, queue]);

  useEffect(() => {
    if (held || !seen || !next) {
      return;
    }

    const turns = window.setInterval(() => {
      // Not behind another tab, and not while someone is typing on her.
      if (document.hidden || performance.now() - playedAt.current < PLAY_MS) {
        return;
      }

      const known = next === 'pixel' ? true : ready.current[next];

      if (known) {
        waited.current = 0;
        put(next);
      } else if ((waited.current += 1) >= PATIENCE) {
        // She is taking too long: another comes, and she goes back in the
        // hat for later in the round.
        waited.current = 0;
        hat.current.unshift(next);
        queue(pick(look));
      }
    }, TURN_MS);

    return () => window.clearInterval(turns);
  }, [held, seen, look, next, pick, put, queue]);

  /** What a late look says of itself: whether this device can draw it. */
  const tell = useCallback(
    (late: LateLook, isReady: boolean) => {
      ready.current[late] = isReady;

      if (coming.current !== late) {
        return;
      }

      // Its turn was coming. If it cannot be drawn, another look takes it.
      const one = isReady ? late : pick(shown.current);

      if (opening.current && (one === 'pixel' || ready.current[one])) {
        // Her first look does not wait for a turn: the sprite was only
        // holding her place.
        put(one);
      } else if (!isReady) {
        queue(one);
      }
    },
    [pick, put, queue],
  );
  const settled = useMemo(
    () => ({
      particles: (isReady: boolean) => tell('particles', isReady),
      code: (isReady: boolean) => tell('code', isReady),
    }),
    [tell],
  );

  // The looks whose hidden game was already reported in this visit.
  const played = useRef(new Set<Look>());
  const play = useCallback(() => {
    playedAt.current = performance.now();

    if (!played.current.has(shown.current)) {
      played.current.add(shown.current);
      track('cat_play', { content_type: 'look', content_id: shown.current });
    }
  }, []);

  const pet = useCallback(() => {
    setPetted((times) => times + 1);
    playPurr();
    track('cat_pet', { content_type: 'look', content_id: shown.current });

    if (!prefersReducedMotion()) {
      // Each look moves its own way under the hand. Not every browser can
      // play it: no harm.
      const { frames, options } = PET_MOVES[shown.current];

      petRef.current?.animate?.(frames, options);
    }
  }, []);

  return (
    <div
      className='ravenna'
      data-look={look}
      data-layer={layerOf(look)}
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
              <div className='ravenna__layer ravenna__layer--studio'>
                <RavennaStudio
                  look={seen && isStudioLook(look) ? look : null}
                  next={isStudioLook(next) ? next : null}
                  petted={petted}
                  locale={locale}
                  onReady={tell}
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
