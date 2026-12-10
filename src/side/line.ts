import { pageWidth } from '../utils/pageWidth';
import { rootPixels } from '../utils/rootToken';
import type { Side } from './sideContext';

// Where the line that splits the page is: `--split-x` on the root element,
// in pixels from the left edge. The panels, the handle and the nav read it.

/** Width of the strip of the other side that stays visible at the edge. */
const edgeWidth = (): number => rootPixels('--edge');

export const placeLine = (x: number): void => {
  document.documentElement.style.setProperty('--split-x', `${x}px`);
};

/** Where the line rests while a side is showing: at the far edge of it. */
export const restPosition = (side: Side): number =>
  side === 'code' ? pageWidth() - edgeWidth() : edgeWidth();

/** A position kept inside the page, with the strip of each side in sight. */
export const clampToPage = (x: number): number => {
  const edge = edgeWidth();

  return Math.min(Math.max(x, edge), pageWidth() - edge);
};
