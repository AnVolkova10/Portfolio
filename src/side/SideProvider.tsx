import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { track } from '../utils/analytics';
import { prefersReducedMotion } from '../utils/prefersReducedMotion';
import { rootMilliseconds } from '../utils/rootToken';
import { clampToPage, placeLine, restPosition } from './line';
import { SideContext, type Side } from './sideContext';
import { useLayoutSide } from './useLayoutSide';
import { useSway } from './useSway';

const readInitialSide = (): Side =>
  new URLSearchParams(window.location.search).get('side') === 'beyond'
    ? 'beyond'
    : 'code';

/** The side goes in the address, so a link can open the page on it. */
const writeSideToAddress = (side: Side): void => {
  const url = new URL(window.location.href);

  if (side === 'beyond') {
    url.searchParams.set('side', 'beyond');
  } else {
    url.searchParams.delete('side');
  }

  window.history.replaceState(null, '', url);
};

/**
 * Which side of the page is showing, and the line between the two: where it
 * rests, how a drag moves it and where it settles.
 */
export const SideProvider = ({ children }: { children: ReactNode }) => {
  const [side, setSide] = useState<Side>(readInitialSide);
  const [dragging, setDragging] = useState(false);
  // What the callbacks read: they must not change with every render.
  const sideRef = useRef(side);
  const draggingRef = useRef(false);
  const { layoutSide, handLayoutTo } = useLayoutSide(side);
  const { sway, stopSway, cancelSway } = useSway(sideRef, draggingRef);

  const startDrag = useCallback(() => {
    cancelSway();
    // A wipe still settling is finished at once, so nothing moves under the finger.
    handLayoutTo(sideRef.current);
    draggingRef.current = true;
    setDragging(true);
  }, [cancelSway, handLayoutTo]);

  const dragTo = useCallback((clientX: number) => {
    placeLine(clampToPage(clientX));
  }, []);

  const settle = useCallback(
    (target: Side) => {
      cancelSway();
      draggingRef.current = false;
      setDragging(false);
      if (sideRef.current !== target) {
        track('side_switch', { content_type: 'side', content_id: target });
      }
      sideRef.current = target;
      setSide(target);
      // The page learns that the drag is over before the line is sent to its
      // edge, not a render later: otherwise the line would jump there with
      // the transition still switched off.
      document.documentElement.dataset.dragging = 'false';
      placeLine(restPosition(target));
      writeSideToAddress(target);
      // The layout follows once the line has arrived.
      handLayoutTo(
        target,
        prefersReducedMotion() ? 0 : rootMilliseconds('--wipe-time') + 40,
      );
    },
    [cancelSway, handLayoutTo],
  );

  // The line rests on its edge, wherever that is as the page changes width.
  useLayoutEffect(() => {
    const rest = () => {
      if (!draggingRef.current) {
        placeLine(restPosition(sideRef.current));
      }
    };
    const observer = new ResizeObserver(rest);

    rest();
    observer.observe(document.documentElement);

    return () => observer.disconnect();
  }, []);

  // Before the first paint: the colours of the page depend on these.
  useLayoutEffect(() => {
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
