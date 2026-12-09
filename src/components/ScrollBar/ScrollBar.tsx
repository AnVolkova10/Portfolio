import './ScrollBarStyles.scss';
import { useEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide } from '../../side/sideContext';
import type { Locale } from '../../types/project';

/** What is shouted when the ball reaches the goal. */
const SHOUT: Record<Locale, string> = { es: '¡GOL!', en: 'GOAL!' };
/** The ball is in once this share of the page has been scrolled. */
const GOAL_AT = 0.985;
/** Radius of the ball, in pixels: it turns one radian for each of them. */
const BALL_RADIUS = 9;

// Where the wave of Code is at a given height: pixels from the left of its
// tile, until each of these heights. Must match the tile in the styles.
const WAVE_PERIOD = 40;
const WAVE_STEPS = [
  [3, 10],
  [7, 7],
  [13, 5],
  [17, 7],
  [23, 10],
  [27, 13],
  [33, 15],
  [37, 13],
  [40, 10],
];

const waveAt = (y: number) => {
  const at = ((y % WAVE_PERIOD) + WAVE_PERIOD) % WAVE_PERIOD;

  return (WAVE_STEPS.find(([until]) => at < until) ?? WAVE_STEPS[0])[1];
};

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Grab {
  startY: number;
  startScroll: number;
}

/**
 * The scrollbar of the page, drawn by the page: the wave of the dividers on
 * Code, with a bead that rides it and paints it as the page is read; a ball
 * that rolls down the touchline to the goal on Beyond code.
 *
 * The page still scrolls on its own, by wheel, keys or touchpad: this only
 * shows where that scroll is, and lets the pointer take it there. It is for
 * devices with a mouse; the rest keep the bar of their browser.
 */
export const ScrollBar = () => {
  const { locale } = useLanguage();
  const { side } = useSide();
  const barRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const grabRef = useRef<Grab | null>(null);
  const scheduleRef = useRef<() => void>(() => {});

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;

      const bar = barRef.current;
      const track = trackRef.current;
      const thumb = thumbRef.current;

      if (!bar || !track || !thumb) {
        return;
      }

      const distance =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        distance > 0 ? Math.min(Math.max(window.scrollY / distance, 0), 1) : 0;
      const top = progress * (track.clientHeight - thumb.offsetHeight);
      // The middle of the thumb, from the top of the bar.
      const middle = track.offsetTop + top + thumb.offsetHeight / 2;
      const turn = prefersReducedMotion()
        ? 0
        : (top / BALL_RADIUS) * (180 / Math.PI);

      // Straight on the element: scrolling must not re-render anything.
      bar.style.setProperty('--thumb-y', `${top.toFixed(1)}px`);
      bar.style.setProperty('--done', `${middle.toFixed(1)}px`);
      bar.style.setProperty('--bead-x', `${waveAt(middle)}px`);
      bar.style.setProperty('--turn', `${turn.toFixed(1)}deg`);
      bar.dataset.goal = String(distance > 0 && progress > GOAL_AT);
    };
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };
    // The page changes height when the side does, without a scroll.
    const observer = new ResizeObserver(schedule);

    scheduleRef.current = schedule;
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

  // Each side has its own track: place the thumb again when it changes.
  useEffect(() => {
    scheduleRef.current();
  }, [side]);

  /** How far the page scrolls for each pixel the thumb travels. */
  const scrollPerPixel = () => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const travel =
      track && thumb ? track.clientHeight - thumb.offsetHeight : 0;
    const distance = document.documentElement.scrollHeight - window.innerHeight;

    return travel > 0 && distance > 0 ? distance / travel : 0;
  };

  const onThumbDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    grabRef.current = { startY: event.clientY, startScroll: window.scrollY };

    if (barRef.current) {
      barRef.current.dataset.grabbing = 'true';
    }
  };

  const onThumbMove = (event: PointerEvent<HTMLDivElement>) => {
    const grab = grabRef.current;

    if (grab) {
      // At once: the thumb stays under the pointer.
      window.scrollTo({
        top: grab.startScroll + (event.clientY - grab.startY) * scrollPerPixel(),
        behavior: 'instant',
      });
    }
  };

  const onThumbUp = () => {
    grabRef.current = null;

    if (barRef.current) {
      delete barRef.current.dataset.grabbing;
    }
  };

  // A press on the track brings the thumb there. The page decides how:
  // smoothly, or at once with reduced motion.
  const onTrackDown = (event: PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    const thumb = thumbRef.current;

    if (event.button !== 0 || !track || !thumb) {
      return;
    }

    const y = event.clientY - track.getBoundingClientRect().top;

    window.scrollTo({ top: (y - thumb.offsetHeight / 2) * scrollPerPixel() });
  };

  return (
    <div
      className={`scroll-bar scroll-bar--${side}`}
      ref={barRef}
      aria-hidden='true'
    >
      <div className='scroll-bar__layer scroll-bar__layer--code'>
        <span className='scroll-bar__wave scroll-bar__wave--rest' />
        <span className='scroll-bar__wave scroll-bar__wave--done' />
      </div>
      <div className='scroll-bar__layer scroll-bar__layer--beyond'>
        <span className='scroll-bar__touchline' />
        <svg className='scroll-bar__goal' viewBox='0 0 32 30'>
          <path
            className='scroll-bar__net'
            d='M5 6v20M9.4 6v20M13.8 6v20M18.2 6v20M22.6 6v20M27 6v20M3 11h26M3 16h26M3 21h26'
          />
          <path d='M3 4v23h26V4' />
        </svg>
        <span className='scroll-bar__shout'>{SHOUT[locale]}</span>
      </div>
      <div
        className='scroll-bar__track'
        ref={trackRef}
        onPointerDown={onTrackDown}
      >
        <div
          className='scroll-bar__thumb'
          ref={thumbRef}
          onPointerDown={onThumbDown}
          onPointerMove={onThumbMove}
          onPointerUp={onThumbUp}
          onPointerCancel={onThumbUp}
        >
          <span className='scroll-bar__bead' />
          <svg className='scroll-bar__ball' viewBox='-12 -12 24 24'>
            <circle r='11' />
            <polygon points='0,-4.6 4.4,-1.4 2.7,3.7 -2.7,3.7 -4.4,-1.4' />
            <path d='M0-4.6V-11M4.4-1.4L10.4-3.4M2.7 3.7L6.5 8.9M-2.7 3.7L-6.5 8.9M-4.4-1.4L-10.4-3.4' />
          </svg>
        </div>
      </div>
    </div>
  );
};
