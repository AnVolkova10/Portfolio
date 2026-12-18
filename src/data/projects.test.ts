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
  it('each has its cover and its gallery among the public files', () => {
    const missing = publishedProjects
      .flatMap((project) => [
        project.media.image?.file ?? `${project.id}: no cover`,
        ...(project.media.gallery ?? []).map((picture) => picture.file),
      ])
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

  it('each gallery keeps one size, so only what changes is seen to move', () => {
    const uneven = publishedProjects.filter((project) => {
      const sizes = (project.media.gallery ?? []).map(
        (picture) => `${picture.width}x${picture.height}`,
      );

      return new Set(sizes).size > 1;
    });

    expect(uneven.map((project) => project.id)).toEqual([]);
  });

  it('names every AI tool next to its own model', () => {
    const [arena] = getProjectsByCategory('professional', 'en').filter(
      (card) => card.id === 'belo-mastercard-labitconf',
    );

    // Spaces inside a pair do not break, so the comparison is on the words.
    expect(arena.aiUsage?.replaceAll('\u00a0', ' ')).toBe(
      'AI assisted: Codex · Sol 6.1 / Claude Code · Opus 5.5',
    );
  });

  it('names each link for what it leads to, in its order', () => {
    const labels = (id: string) =>
      getProjectsByCategory('professional', 'en')
        .find((card) => card.id === id)
        ?.links.map((link) => link.label);

    expect(labels('ypf-conexion-weblens')).toEqual([
      'Case video',
      'Website',
      'Press article',
    ]);
    // Two sites of one project go by their own names.
    expect(labels('open-syllabus')).toEqual(['Course Matcher', 'Analytics']);
  });

  it('says what a campaign won at each festival, best metal first', () => {
    const awards = (locale: 'es' | 'en') =>
      getProjectsByCategory('professional', locale)
        .find((card) => card.id === 'ypf-conexion-weblens')
        ?.awards.map((award) => ({
          ...award,
          // The number does not part from its metal: compare the words.
          metals: award.metals.map((metal) => metal.replaceAll('\u00a0', ' ')),
        }));

    expect(awards('es')).toEqual([
      {
        festival: 'MMA Smarties Hispanic LATAM 2026',
        short: 'Smarties',
        best: 'bronze',
        count: 1,
        metals: ['Bronce'],
      },
      {
        festival: 'Premio +Digital 2026',
        short: '+Digital',
        best: 'silver',
        count: 4,
        metals: ['Plata', '3 Bronces'],
      },
    ]);
    expect(awards('en')?.[1].metals).toEqual(['Silver', '3 Bronzes']);
  });

  it('names a merit as its festival does, in both languages', () => {
    const award = (locale: 'es' | 'en') =>
      getProjectsByCategory('professional', locale).find(
        (card) => card.id === 'sprite-antiban-ad',
      )?.awards[0];

    expect(award('es')).toEqual({
      festival: 'The One Show 2025',
      short: 'One Show',
      best: 'merit',
      count: 1,
      metals: ['Merit'],
    });
    expect(award('en')?.metals).toEqual(['Merit']);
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
    // Names (a game, a football format, a board) read the same in both
    // languages.
    const names = /VALORANT|Dungeons & Dragons|ESP32/;
    const untranslated = spanish('en').filter(
      (item, index) => item === spanish('es')[index] && !names.test(item),
    );

    expect(untranslated).toEqual([]);
  });

  it('my own projects follow the order they are given', () => {
    const order = publishedProjects
      .filter((project) => project.category === 'own')
      .map((project) => project.order);

    expect(order).toEqual([...order].sort((a, b) => a - b));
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
