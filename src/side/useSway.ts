import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { placeLine, restPosition } from './line';
import { SWAY_MS, type Side } from './sideContext';

/** How far each swing goes, as a share of the first. */
const SWINGS = [1, 0.62, 0.34];

// Three swings out and back, each one shorter than the one before. Every
// swing eases out of the edge and eases back into it: no sharp turns.
// `time` runs from 0 to 1.
const reachAt = (time: number): number => {
  const spans = SWINGS.map(Math.sqrt);
  const total = spans.reduce((sum, span) => sum + span, 0);
  let from = 0;

  for (const [index, span] of spans.entries()) {
    const length = span / total;

    if (time < from + length) {
      const point = (time - from) / length;

      return SWINGS[index] * Math.sin(Math.PI * point) ** 2;
    }

    from += length;
  }

  return 0;
};

interface Sway {
  /** Throws the resting line `amount` pixels into the page and back. */
  sway: (amount: number) => void;
  /** Cuts a sway short and eases the line back to its edge. */
  stopSway: () => void;
  /** Cuts a sway short and leaves the line where it is, for who takes it next. */
  cancelSway: () => void;
}

/**
 * The sway of the line at rest: it shows the other side for a moment and
 * changes nothing but where the line is. It never starts during a drag.
 */
export const useSway = (
  sideRef: RefObject<Side>,
  draggingRef: RefObject<boolean>,
): Sway => {
  const frame = useRef(0);

  const cancelSway = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    delete document.documentElement.dataset.swaying;
  }, []);

  const sway = useCallback(
    (amount: number) => {
      if (draggingRef.current || frame.current) {
        return;
      }

      const start = performance.now();
      const step = (now: number) => {
        const time = (now - start) / SWAY_MS;
        const rest = restPosition(sideRef.current);
        const reach = time < 1 ? amount * reachAt(time) : 0;

        placeLine(sideRef.current === 'code' ? rest - reach : rest + reach);

        if (time < 1) {
          frame.current = requestAnimationFrame(step);
        } else {
          cancelSway();
        }
      };

      // Every frame is placed by hand: the styles keep their transition out.
      document.documentElement.dataset.swaying = 'true';
      frame.current = requestAnimationFrame(step);
    },
    [sideRef, draggingRef, cancelSway],
  );

  const stopSway = useCallback(() => {
    if (!frame.current) {
      return;
    }

    cancelSway();

    if (!draggingRef.current) {
      placeLine(restPosition(sideRef.current));
    }
  }, [sideRef, draggingRef, cancelSway]);

  useEffect(() => cancelSway, [cancelSway]);

  return { sway, stopSway, cancelSway };
};
