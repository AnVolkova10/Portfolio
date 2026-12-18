import { STUDIO_LOOKS, type StudioLook } from './studio/looks';

/** The ways Ravenna is drawn. She starts as the first; the rest take turns. */
export const LOOKS = ['pixel', 'particles', 'code', ...STUDIO_LOOKS] as const;

export type Look = (typeof LOOKS)[number];

/** The looks that are fetched after the page, and may not get to be drawn. */
export type LateLook = Exclude<Look, 'pixel'>;

/** What draws a look: three have their own, the rest share the studio. */
export type Layer = 'pixel' | 'particles' | 'code' | 'studio';

export const isStudioLook = (look: Look | null): look is StudioLook =>
  STUDIO_LOOKS.includes(look as StudioLook);

export const layerOf = (look: Look): Layer =>
  isStudioLook(look) ? 'studio' : (look as Layer);

/** The same looks in any order: a hat they are drawn from. */
export const shuffled = (looks: readonly Look[]): Look[] => {
  const hat = [...looks];

  for (let last = hat.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(Math.random() * (last + 1));

    [hat[last], hat[pick]] = [hat[pick], hat[last]];
  }

  return hat;
};

/**
 * Draws the next look from the hat, filling it again when it is empty: so
 * every look has its turn before any comes back, in an order nobody knows.
 * Never the one on show, and none of those that cannot be drawn.
 */
export const drawNext = (
  hat: Look[],
  now: Look,
  cannot: (look: Look) => boolean,
): Look => {
  for (let tries = 0; tries < LOOKS.length * 2; tries += 1) {
    if (!hat.length) {
      hat.push(...shuffled(LOOKS));

      // The one on show does not open the new round: it goes last in it.
      if (hat[hat.length - 1] === now) {
        hat.unshift(hat.pop() as Look);
      }
    }

    const next = hat.pop() as Look;

    if (next !== now && !cannot(next)) {
      return next;
    }
  }

  return 'pixel';
};

/** What every late look with a drawing of its own is told. */
export interface LateLookProps {
  /** Whether she is the one on show: nothing is drawn while she is not. */
  active: boolean;
  /** How many times she was petted: each look answers in its own way. */
  petted: number;
  /** Told once: whether this device can draw her. */
  onSettled: (drawn: boolean) => void;
}
