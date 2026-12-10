import { useCallback, useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';

/** How long each picture stays before the next one comes in. */
export const TURN_MS = 2000;

interface Turn {
  current: number;
  /** The one that was showing before, kept underneath while the next fades in. */
  previous: number | null;
}

/**
 * Which of `count` pictures is showing. It moves on by itself while `playing`,
 * unless the reader asked for less motion or is holding it: then it waits.
 * Choosing a picture starts its wait again.
 */
export const useRotation = (count: number, playing: boolean) => {
  const [turn, setTurn] = useState<Turn>({ current: 0, previous: null });
  const [held, setHeld] = useState(false);

  const select = useCallback((next: number) => {
    setTurn((last) =>
      next === last.current ? last : { current: next, previous: last.current },
    );
  }, []);

  useEffect(() => {
    if (!playing || held || count < 2 || prefersReducedMotion()) {
      return;
    }

    const timer = window.setTimeout(
      () => select((turn.current + 1) % count),
      TURN_MS,
    );

    return () => window.clearTimeout(timer);
  }, [count, held, playing, select, turn]);

  const hold = useCallback(() => setHeld(true), []);
  const release = useCallback(() => setHeld(false), []);

  return { ...turn, select, hold, release };
};
