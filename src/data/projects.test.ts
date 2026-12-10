import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ProjectCategory } from '../types/project';
import { getProjectsByCategory, publishedProjects } from './projects';

const CATEGORIES: ProjectCategory[] = [
  'professional',
  'own',
  'lab',
  'beyond-code',
  'audiovisual',
];

const cards = (locale: 'es' | 'en') =>
  CATEGORIES.flatMap((category) => getProjectsByCategory(category, locale));

// The catalogue itself: what the page is built from.
describe('the published projects', () => {
  it('each has its cover among the public files', () => {
    const missing = publishedProjects
      .map((project) => project.media.image?.file ?? `${project.id}: no cover`)
      .filter((file) => !existsSync(resolve('public', file)));

    expect(missing).toEqual([]);
  });

  it('each shows up once, under its own category', () => {
    const ids = cards('en').map((card) => card.id);

    expect(ids).toHaveLength(publishedProjects.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(['es', 'en'] as const)('each is fully written in %s', (locale) => {
    const unfinished = cards(locale).filter(
      (card) =>
        !card.title.trim() ||
        !card.description.trim() ||
        !card.summary.trim() ||
        !card.role.trim(),
    );

    expect(unfinished.map((card) => card.id)).toEqual([]);
  });

  it('each lists a core that is part of its stack', () => {
    const stray = cards('es').filter((card) =>
      card.coreStack.some((item) => !card.stack.includes(item)),
    );

    expect(stray.map((card) => card.id)).toEqual([]);
  });

  it('none shows the version of a technology', () => {
    const versioned = cards('en')
      .flatMap((card) => card.stack)
      .filter((item) => /^(React|TypeScript|Vite|Next\.js) \d/.test(item));

    expect(versioned).toEqual([]);
  });

  it('each word of a stack that is not a technology has its English', () => {
    const spanish = (locale: 'es' | 'en') =>
      cards(locale)
        .filter((card) => card.side === 'beyond')
        .flatMap((card) => card.stack.map((item) => `${card.id}: ${item}`));
    // Names (a game, a football format) read the same in both languages.
    const names = /VALORANT|Dungeons & Dragons/;
    const untranslated = spanish('en').filter(
      (item, index) => item === spanish('es')[index] && !names.test(item),
    );

    expect(untranslated).toEqual([]);
  });

  it('the featured ones come first in their category', () => {
    for (const category of CATEGORIES) {
      const featured = publishedProjects
        .filter((project) => project.category === category)
        .map((project) => project.featured);

      expect(featured).toEqual(
        [...featured].sort((a, b) => Number(b) - Number(a)),
      );
    }
  });
});
