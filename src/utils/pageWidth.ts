/**
 * The width of the page itself, in pixels: the window without the column
 * where the scrollbar is drawn. The line that splits the page lives in this
 * width, so everything that places it has to measure the same thing.
 */
export const pageWidth = (): number => document.body.clientWidth;
