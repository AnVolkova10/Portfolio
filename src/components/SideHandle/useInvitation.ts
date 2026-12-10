import { useEffect, useState } from 'react';
import { useScrollFrame } from '../../hooks/useScrollFrame';
import { SWAY_MS, useSide } from '../../side/sideContext';
import { pageWidth } from '../../utils/pageWidth';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { rootPixels } from '../../utils/rootToken';

/** How often the line sways, and how long its words stay. */
const CALL_EVERY = 9500;
const CALL_FIRST = 1400;
const CALL_HOLD = 3800;
/**
 * On a narrow page the words sit next to the picture, at the top. There they
 * are clear of the text only until the page moves this much.
 */
const NARROW_TOP = 40;

/**
 * The invitation to cross to the other side. While it is `wanted` and the
 * reader is on the first screen, the line sways now and then; once it is
 * back at rest, the words are written next to it.
 *
 * Returns whether the words are showing.
 */
export const useInvitation = (wanted: boolean): boolean => {
  const { sway, stopSway } = useSide();
  const [atTop, setAtTop] = useState(true);
  const [calling, setCalling] = useState(false);
  const inviting = wanted && atTop;

  useScrollFrame(() => {
    setAtTop(
      window.scrollY <
        (window.innerWidth <= rootPixels('--tablet')
          ? NARROW_TOP
          : window.innerHeight * 0.5),
    );
  });

  useEffect(() => {
    if (!inviting) {
      return;
    }

    const still = prefersReducedMotion();
    const timers: number[] = [];
    const call = () => {
      // With reduced motion the line stays put and the words come out once.
      const wait = still ? 0 : SWAY_MS + 120;

      if (!still) {
        sway(Math.min(110, pageWidth() * 0.2));
      }

      timers.push(
        window.setTimeout(() => setCalling(true), wait),
        window.setTimeout(() => setCalling(false), wait + CALL_HOLD),
      );
    };
    let loop: number | undefined;

    timers.push(
      window.setTimeout(() => {
        call();

        if (!still) {
          loop = window.setInterval(call, CALL_EVERY);
        }
      }, CALL_FIRST),
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearInterval(loop);
      stopSway();
      setCalling(false);
    };
  }, [inviting, sway, stopSway]);

  return calling;
};
