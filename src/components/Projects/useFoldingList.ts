import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';

/** A list that is folding away: its animation, and what keeps the anchor still. */
interface Fold {
  animation: Animation;
  hold: () => void;
  /** Lets go of the list: the animation is cancelled and its cut lifted. */
  drop: () => void;
}

/** An animation of the height of an element, and how to end it early. */
interface Eased {
  animation: Animation;
  drop: () => void;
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

/** How many height animations are cutting each element right now. */
const cuts = new WeakMap<HTMLElement, number>();

/**
 * Eases the height of an element from one size to another, cutting what
 * does not fit meanwhile. It leaves no style behind once it is over: when
 * it ends, or, if told to hold the last frame, when it is dropped.
 *
 * The cut is a style on the element and not a step of the animation: a cut
 * that an animation leaves behind when it is cancelled keeps the browser
 * from taking clicks on what is inside, though it is back on show.
 */
const easeHeight = (
  element: HTMLElement,
  from: number,
  to: number,
  fill: FillMode = 'none',
): Eased => {
  const animation = element.animate(
    [{ height: `${from}px` }, { height: `${to}px` }],
    {
      duration: Math.min(Math.max(Math.abs(to - from) * 0.4, 450), 950),
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill,
    },
  );
  let over = false;
  const uncut = () => {
    if (over) {
      return;
    }

    over = true;

    const left = (cuts.get(element) ?? 1) - 1;

    cuts.set(element, left);

    // Another animation may have taken over: the last one lifts the cut.
    if (left <= 0) {
      element.style.overflow = '';
    }
  };

  cuts.set(element, (cuts.get(element) ?? 0) + 1);
  element.style.overflow = 'clip';
  animation.addEventListener('cancel', uncut);

  // One that holds its last frame still cuts after it has finished.
  if (fill === 'none') {
    animation.addEventListener('finish', uncut);
  }

  return {
    animation,
    // Not left to the event of the cancelling: it can come late.
    drop: () => {
      animation.cancel();
      uncut();
    },
  };
};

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
      folded.drop();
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
    const { animation, drop } = easeHeight(
      list,
      list.offsetHeight,
      to,
      'forwards',
    );

    fold.current = { animation, hold, drop };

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
    fold.current?.drop();
    fold.current = null;
    remember();
    setExpanded(false);
    setOpen(false);
  };

  return { listRef, anchorRef, expanded, open, showAll, showFewer, reset };
};
