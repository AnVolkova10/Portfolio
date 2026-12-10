// Some measures belong to the styles and are needed by the scripts too. The
// styles keep them as custom properties on the root element, and the scripts
// read them from there: each one is written down once.

const rootValue = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A length the styles keep on the root element, in pixels. */
export const rootPixels = (name: string): number =>
  Number.parseFloat(rootValue(name)) || 0;

/** A duration the styles keep on the root element, in milliseconds. */
export const rootMilliseconds = (name: string): number => {
  const value = rootValue(name);
  const amount = Number.parseFloat(value) || 0;

  return value.endsWith('ms') ? amount : amount * 1000;
};
