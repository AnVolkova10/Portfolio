import type { LocalizedText } from '../types/project';

/**
 * A text of the page, in Spanish and in English. With one argument, a text
 * that reads the same in both: a name, mostly.
 */
export const t = (es: string, en: string = es): LocalizedText => ({ es, en });
