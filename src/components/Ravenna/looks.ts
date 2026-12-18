/** The ways Ravenna is drawn, in the order they take turns. */
export const LOOKS = ['pixel', 'solid', 'particles', 'code'] as const;

export type Look = (typeof LOOKS)[number];

/** The looks that are fetched after the page, and may not get to be drawn. */
export type LateLook = Exclude<Look, 'pixel'>;

/** What every late look is told. */
export interface LateLookProps {
  /** Whether she is the one on show: nothing is drawn while she is not. */
  active: boolean;
  /** How many times she was petted: each look answers in its own way. */
  petted: number;
  /** Told once: whether this device can draw her. */
  onSettled: (drawn: boolean) => void;
}
