import { describe, expect, it } from 'vitest';
import { messages } from '../i18n/messages';
import * as about from './about';
import * as copy from './copy';
import * as sides from './sides';
import * as skills from './skills';

/** Every text of the page that is written in both languages, with its path. */
const pairs = (value: unknown, path: string): [string, unknown, unknown][] => {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => pairs(item, `${path}[${index}]`));
  }

  if (typeof value !== 'object' || value === null) {
    return [];
  }

  const record = value as Record<string, unknown>;

  if ('es' in record || 'en' in record) {
    return [[path, record.es, record.en]];
  }

  return Object.entries(record).flatMap(([key, item]) =>
    pairs(item, `${path}.${key}`),
  );
};

const isWritten = (value: unknown): boolean =>
  Array.isArray(value)
    ? value.length > 0 && value.every(isWritten)
    : typeof value === 'string'
      ? value.trim().length > 0
      : typeof value === 'object' && value !== null;

const shape = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(shape)
    : typeof value === 'object' && value !== null
      ? Object.fromEntries(
          Object.entries(value).map(([key, item]) => [key, shape(item)]),
        )
      : typeof value;

describe('the copy of the page', () => {
  it('is written in Spanish and in English, everywhere', () => {
    const all = pairs({ about, copy, sides, skills }, 'data');
    const missing = all
      .filter(([, es, en]) => !isWritten(es) || !isWritten(en))
      .map(([path]) => path);

    expect(all.length).toBeGreaterThan(50);
    expect(missing).toEqual([]);
  });

  it('lists the same number of things in both languages', () => {
    const uneven = pairs({ about, copy, sides, skills }, 'data')
      .filter(
        ([, es, en]) =>
          Array.isArray(es) && Array.isArray(en) && es.length !== en.length,
      )
      .map(([path]) => path);

    expect(uneven).toEqual([]);
  });

  it('has the same messages in both languages', () => {
    expect(shape(messages.es)).toEqual(shape(messages.en));
  });
});
