import { useEffect, useRef } from 'react';

/**
 * Runs `update` at most once a frame while the page scrolls or changes size,
 * and once at the start. For what follows the scroll by writing straight on
 * an element: nothing here re-renders.
 */
export const useScrollFrame = (update: () => void): void => {
  const latest = useRef(update);

  useEffect(() => {
    latest.current = update;
  });

  useEffect(() => {
    let frame = 0;

    const run = () => {
      frame = 0;
      latest.current();
    };
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(run);
      }
    };
    // The page changes height when the side does, without a scroll.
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
};
