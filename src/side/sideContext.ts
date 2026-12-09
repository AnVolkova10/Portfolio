import { createContext, useContext } from 'react';

export type Side = 'code' | 'beyond';

/** How long the line takes to sway and come back to rest. */
export const SWAY_MS = 1900;

export interface SideContextValue {
  /** The side the page is on, or is heading to while the wipe settles. */
  side: Side;
  /** The side that gives every section its height. It follows `side` once the wipe ends. */
  layoutSide: Side;
  dragging: boolean;
  /** Moves the line to a horizontal position, in pixels from the left edge. */
  dragTo: (clientX: number) => void;
  startDrag: () => void;
  /** Ends a drag or a switch: the page comes to rest on `target`. */
  settle: (target: Side) => void;
  /**
   * Throws the resting line `amount` pixels into the page and lets it bounce
   * back to its edge, showing the other side for a moment. It changes nothing
   * but where the line is.
   */
  sway: (amount: number) => void;
  stopSway: () => void;
}

export const SideContext = createContext<SideContextValue | undefined>(
  undefined,
);

export const otherSide = (side: Side): Side =>
  side === 'code' ? 'beyond' : 'code';

export const useSide = (): SideContextValue => {
  const context = useContext(SideContext);

  if (!context) {
    throw new Error('useSide must be used within SideProvider.');
  }

  return context;
};
