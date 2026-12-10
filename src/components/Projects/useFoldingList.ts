import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';

/** A list that is folding away: its animation, and what keeps the anchor still. */
interface Fold {
  animation: Animation;
  hold: () => void;
}

export interface FoldingList<
  List extends HTMLElement,
  Anchor extends HTMLElement,
> {
  /** The element whose children are the items. */
  listRef: RefObject<List | null>;
  /** What stays where it is on the screen while the list folds: its button. */
  anchorRef: RefObject<Anchor | null>;
  /** What was asked for. */
  expanded: boolean;
  /**
   * Whether the items past the first ones are on the page. It differs from
   * `expanded` while the list folds away: they leave once it has closed.
   */
  open: boolean;
  showAll: () => void;
  showFewer: () => void;
  /** Call before changing what the list holds: back to the first items. */
  reset: () => void;
}

/**
 * Eases the height of an element from one size to another. It leaves no
 * style behind unless told to hold the last frame.
 */
const easeHeight = (
  element: HTMLElement,
  from: number,
  to: number,
  fill: FillMode = 'none',
) =>
  element.animate(
    [
      { height: `${from}px`, overflow: 'clip' },
      { height: `${to}px`, overflow: 'clip' },
    ],
    {
      duration: Math.min(Math.max(Math.abs(to - from) * 0.4, 450), 950),
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill,
    },
  );

/**
 * A list that shows its first items and opens to show them all. Opening,
 * folding and changing its content (`content` is whatever identifies it)
 * all ease the height of the list instead of jumping to it.
 */
export const useFoldingList = <
  List extends HTMLElement = HTMLElement,
  Anchor extends HTMLElement = HTMLElement,
>(
  firstItems: number,
  content: unknown,
): FoldingList<List, Anchor> => {
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const listRef = useRef<List>(null);
  const anchorRef = useRef<Anchor>(null);
  /** The height the list had before the change that is being shown. */
  const heightBefore = useRef<number | null>(null);
  const fold = useRef<Fold | null>(null);

  // After the items change, the list grows or shrinks to its new height.
  useLayoutEffect(() => {
    const list = listRef.current;
    const from = heightBefore.current;
    const folded = fold.current;

    heightBefore.current = null;
    fold.current = null;

    // The folded list held its last height until its items were gone. Now
    // they are: let go of it, with the anchor still in its place.
    if (folded) {
      folded.animation.cancel();
      folded.hold();
    }

    if (!list || from === null || prefersReducedMotion()) {
      return;
    }

    const to = list.offsetHeight;

    if (Math.abs(to - from) > 1) {
      easeHeight(list, from, to);
    }
  }, [open, content]);

  const remember = () => {
    heightBefore.current = listRef.current?.offsetHeight ?? null;
  };

  const showAll = () => {
    remember();
    setExpanded(true);
    setOpen(true);
  };

  // The list folds up towards its first items while the anchor stays where
  // it is on the screen; only then do the other items leave the page.
  const showFewer = () => {
    const list = listRef.current;
    const anchor = anchorRef.current;
    const last = list?.children[firstItems - 1];

    setExpanded(false);

    if (!list || !anchor || !last) {
      setOpen(false);

      return;
    }

    const to =
      last.getBoundingClientRect().bottom - list.getBoundingClientRect().top;
    const anchorTop = anchor.getBoundingClientRect().top;
    const hold = () => {
      const drift = anchor.getBoundingClientRect().top - anchorTop;

      if (Math.abs(drift) > 0.5) {
        window.scrollBy({ top: drift, behavior: 'instant' });
      }
    };
    const animation = easeHeight(list, list.offsetHeight, to, 'forwards');

    fold.current = { animation, hold };

    if (prefersReducedMotion()) {
      animation.finish();
      setOpen(false);

      return;
    }

    let frame = requestAnimationFrame(function follow() {
      hold();
      frame = requestAnimationFrame(follow);
    });

    animation.finished
      .catch(() => undefined)
      .then(() => {
        cancelAnimationFrame(frame);
        setOpen(false);
      });
  };

  const reset = () => {
    // A list caught folding is dropped where it is.
    fold.current?.animation.cancel();
    fold.current = null;
    remember();
    setExpanded(false);
    setOpen(false);
  };

  return { listRef, anchorRef, expanded, open, showAll, showFewer, reset };
};
