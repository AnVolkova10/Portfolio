/** The ways Ravenna is drawn, in the order they take turns. */
export const LOOKS = ['pixel', 'solid'] as const;

export type Look = (typeof LOOKS)[number];
