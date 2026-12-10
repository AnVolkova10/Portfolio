import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { Side } from './sideContext';

/** How far below the top of the window we look to decide which section is being read. */
const READING_LINE = 140;

interface ReadingPlace {
  section: Element;
  top: number;
}

interface LayoutSide {
  /** The side that gives every section its height. */
  layoutSide: Side;
  /** Hands the layout to `target`, now or after `delay` milliseconds. */
  handLayoutTo: (target: Side, delay?: number) => void;
}

/**
 * The side that holds the layout. It follows the side that is showing, late:
 * only once the wipe has ended, so nothing changes height in the middle of it.
 *
 * Sections do change height when it moves. The section being read (anything
 * marked `data-section`) is remembered first and put back where it was.
 */
export const useLayoutSide = (initial: Side): LayoutSide => {
  const [layoutSide, setLayoutSide] = useState<Side>(initial);
  const current = useRef(initial);
  const timer = useRef<number | undefined>(undefined);
  const reading = useRef<ReadingPlace | null>(null);

  const handNow = useCallback((target: Side) => {
    if (current.current === target) {
      return;
    }

    const section = [...document.querySelectorAll('[data-section]')].find(
      (element) => {
        const rect = element.getBoundingClientRect();

        return rect.top <= READING_LINE && rect.bottom > READING_LINE;
      },
    );

    reading.current = section
      ? { section, top: section.getBoundingClientRect().top }
      : null;
    current.current = target;
    setLayoutSide(target);
  }, []);

  const handLayoutTo = useCallback(
    (target: Side, delay = 0) => {
      window.clearTimeout(timer.current);

      if (delay > 0) {
        timer.current = window.setTimeout(() => handNow(target), delay);
      } else {
        handNow(target);
      }
    },
    [handNow],
  );

  useLayoutEffect(() => {
    const place = reading.current;

    reading.current = null;

    if (!place) {
      return;
    }

    const rect = place.section.getBoundingClientRect();
    let shift = rect.top - place.top;

    // The reader was further down this section than the new side is long:
    // start them at its top instead of dropping them into the next one.
    if (rect.bottom - shift < window.innerHeight * 0.35) {
      shift = rect.top;
    }

    if (shift !== 0) {
      window.scrollBy({ top: shift, behavior: 'instant' });
    }
  }, [layoutSide]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { layoutSide, handLayoutTo };
};
