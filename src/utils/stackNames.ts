/** Names that end in a number which is part of the name, not a version. */
const NUMBER_IS_NAME = new Set([
  'Fútbol 5',
  'Fútbol 7',
  'Google Analytics 4',
  'Replit Agent 3',
]);

/**
 * The name of a technology without its version: "React 18" reads "React".
 * The data keeps the version; the page does not show it.
 */
export const withoutVersion = (item: string): string =>
  NUMBER_IS_NAME.has(item) ? item : item.replace(/\s\d+(\.\d+)*$/, '');
