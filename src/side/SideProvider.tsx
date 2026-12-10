import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { pageWidth } from '../utils/pageWidth';
import { SideContext, SWAY_MS, type Side } from './sideContext';
import { prefersReducedMotion } from '../utils/prefersReducedMotion';

/** Must match `$wipe-time` in `styles/_theme.scss`. */
const SETTLE_MS = 700;
/** How far below the top of the window we look to decide which section is being read. */
const READING_LINE = 140;
/** The sway of the line: how far each swing goes, as a share of the first. */
const BOUNCES = [1, 0.62, 0.34];

// Three swings out and back, each one shorter than the one before. Every
// swing eases out of the edge and eases back into it: no sharp turns.
// `time` runs from 0 to 1.
const bounceAt = (time: number) => {
  const spans = BOUNCES.map(Math.sqrt);
  const total = spans.reduce((sum, span) => sum + span, 0);
  let from = 0;

  for (const [index, span] of spans.entries()) {
    const length = span / total;

    if (time < from + length) {
      const point = (time - from) / length;

      return BOUNCES[index] * Math.sin(Math.PI * point) ** 2;
    }

    from += length;
  }

  return 0;
};

/** Width of the strip of the other side that stays visible at the edge. */
const edgeFor = (width: number) => (width < 600 ? 18 : 30);

const restPosition = (side: Side) => {
  const width = pageWidth();

  return side === 'code' ? width - edgeFor(width) : edgeFor(width);
};

const readInitialSide = (): Side =>
  new URLSearchParams(window.location.search).get('side') === 'beyond'
    ? 'beyond'
    : 'code';

interface ReadingAnchor {
  element: Element;
  top: number;
}

export const SideProvider = ({ children }: { children: ReactNode }) => {
  const [side, setSide] = useState<Side>(readInitialSide);
  const [layoutSide, setLayoutSide] = useState<Side>(side);
  const [dragging, setDragging] = useState(false);
  const sideRef = useRef(side);
  const layoutSideRef = useRef(layoutSide);
  const draggingRef = useRef(false);
  const swapTimer = useRef<number | undefined>(undefined);
  const anchorRef = useRef<ReadingAnchor | null>(null);
  const swayFrame = useRef(0);

  const place = useCallback((x: number) => {
    document.documentElement.style.setProperty('--split-x', `${x}px`);
  }, []);

  // Sections change height when the side that holds them changes. Remember
  // which section is being read so it can stay where it is.
  const swapLayout = useCallback((target: Side) => {
    window.clearTimeout(swapTimer.current);
    swapTimer.current = undefined;

    if (layoutSideRef.current === target) {
      return;
    }

    const reading = [...document.querySelectorAll('[data-pair]')].find(
      (element) => {
        const rect = element.getBoundingClientRect();

        return rect.top <= READING_LINE && rect.bottom > READING_LINE;
      },
    );

    anchorRef.current = reading
      ? { element: reading, top: reading.getBoundingClientRect().top }
      : null;
    layoutSideRef.current = target;
    setLayoutSide(target);
  }, []);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;

    anchorRef.current = null;

    if (!anchor) {
      return;
    }

    const rect = anchor.element.getBoundingClientRect();
    let shift = rect.top - anchor.top;

    // The reader was further down this section than the new side is long:
    // start them at its top instead of dropping them into the next one.
    if (rect.bottom - shift < window.innerHeight * 0.35) {
      shift = rect.top;
    }

    if (shift !== 0) {
      window.scrollBy({ top: shift, behavior: 'instant' });
    }
  }, [layoutSide]);

  const cancelSway = useCallback(() => {
    cancelAnimationFrame(swayFrame.current);
    swayFrame.current = 0;
    delete document.documentElement.dataset.swaying;
  }, []);

  const startDrag = useCallback(() => {
    cancelSway();
    // A wipe still settling is finished at once, so nothing moves under the finger.
    swapLayout(sideRef.current);
    draggingRef.current = true;
    setDragging(true);
  }, [cancelSway, swapLayout]);

  const dragTo = useCallback(
    (clientX: number) => {
      const width = pageWidth();
      const edge = edgeFor(width);

      place(Math.min(Math.max(clientX, edge), width - edge));
    },
    [place],
  );

  const settle = useCallback(
    (target: Side) => {
      cancelSway();
      draggingRef.current = false;
      setDragging(false);
      sideRef.current = target;
      setSide(target);
      // The page learns that the drag is over before the line is sent to its
      // edge, not a render later: otherwise the line would jump there with
      // the transition still switched off.
      document.documentElement.dataset.dragging = 'false';
      place(restPosition(target));

      const url = new URL(window.location.href);

      if (target === 'beyond') {
        url.searchParams.set('side', 'beyond');
      } else {
        url.searchParams.delete('side');
      }

      window.history.replaceState(null, '', url);
      window.clearTimeout(swapTimer.current);

      if (layoutSideRef.current === target) {
        return;
      }

      if (prefersReducedMotion()) {
        swapLayout(target);
      } else {
        swapTimer.current = window.setTimeout(
          () => swapLayout(target),
          SETTLE_MS + 40,
        );
      }
    },
    [place, cancelSway, swapLayout],
  );

  const sway = useCallback(
    (amount: number) => {
      if (draggingRef.current || swayFrame.current) {
        return;
      }

      const start = performance.now();
      const step = (now: number) => {
        const time = (now - start) / SWAY_MS;
        const rest = restPosition(sideRef.current);
        const reach = time < 1 ? amount * bounceAt(time) : 0;

        place(sideRef.current === 'code' ? rest - reach : rest + reach);

        if (time < 1) {
          swayFrame.current = requestAnimationFrame(step);
        } else {
          cancelSway();
        }
      };

      // Every frame is placed by hand, so the settle transition stays out of it.
      document.documentElement.dataset.swaying = 'true';
      swayFrame.current = requestAnimationFrame(step);
    },
    [place, cancelSway],
  );

  // Cut short from outside, the line eases back to its edge.
  const stopSway = useCallback(() => {
    if (!swayFrame.current) {
      return;
    }

    cancelSway();

    if (!draggingRef.current) {
      place(restPosition(sideRef.current));
    }
  }, [place, cancelSway]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const rest = () => {
      if (!draggingRef.current) {
        place(restPosition(sideRef.current));
      }
    };
    const observer = new ResizeObserver(rest);

    rest();
    observer.observe(root);

    return () => {
      observer.disconnect();
      window.clearTimeout(swapTimer.current);
      cancelSway();
    };
  }, [place, cancelSway]);

  useEffect(() => {
    const root = document.documentElement;

    root.dataset.side = side;
    root.dataset.dragging = String(dragging);
  }, [side, dragging]);

  const value = useMemo(
    () => ({
      side,
      layoutSide,
      dragging,
      dragTo,
      startDrag,
      settle,
      sway,
      stopSway,
    }),
    [side, layoutSide, dragging, dragTo, startDrag, settle, sway, stopSway],
  );

  return <SideContext.Provider value={value}>{children}</SideContext.Provider>;
};
