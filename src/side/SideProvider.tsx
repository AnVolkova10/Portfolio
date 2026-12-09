import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SideContext, type Side } from './sideContext';

/** Must match the settle transition in `styles/_theme.scss`. */
const SETTLE_MS = 550;
/** How far below the top of the window we look to decide which section is being read. */
const READING_LINE = 140;

/** Width of the strip of the other side that stays visible at the edge. */
const edgeFor = (width: number) => (width < 600 ? 18 : 30);

// The scrollbar is not part of the page: measure the document, not the window.
const pageWidth = () => document.documentElement.clientWidth;

const restPosition = (side: Side) => {
  const width = pageWidth();

  return side === 'code' ? width - edgeFor(width) : edgeFor(width);
};

const readInitialSide = (): Side =>
  new URLSearchParams(window.location.search).get('side') === 'beyond'
    ? 'beyond'
    : 'code';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  const startDrag = useCallback(() => {
    // A wipe still settling is finished at once, so nothing moves under the finger.
    swapLayout(sideRef.current);
    draggingRef.current = true;
    setDragging(true);
  }, [swapLayout]);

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
      draggingRef.current = false;
      setDragging(false);
      sideRef.current = target;
      setSide(target);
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
    [place, swapLayout],
  );

  const lean = useCallback(
    (amount: number) => {
      if (draggingRef.current) {
        return;
      }

      const rest = restPosition(sideRef.current);

      place(sideRef.current === 'code' ? rest - amount : rest + amount);
    },
    [place],
  );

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
    };
  }, [place]);

  useEffect(() => {
    const root = document.documentElement;

    root.dataset.side = side;
    root.dataset.dragging = String(dragging);
  }, [side, dragging]);

  const value = useMemo(
    () => ({ side, layoutSide, dragging, dragTo, startDrag, settle, lean }),
    [side, layoutSide, dragging, dragTo, startDrag, settle, lean],
  );

  return <SideContext.Provider value={value}>{children}</SideContext.Provider>;
};
