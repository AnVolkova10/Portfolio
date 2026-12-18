/** The ways Ravenna is drawn, in the order they take turns. */
export const LOOKS = ['drawing', 'solid', 'pixel'] as const;

export type Look = (typeof LOOKS)[number];
