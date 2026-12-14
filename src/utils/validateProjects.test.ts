import { describe, expect, it } from 'vitest';
import { validateProjects } from './validateProjects';

const text = (value: string) => ({ es: value, en: value });

const project = (changes: Record<string, unknown> = {}) => ({
  id: 'sample',
  slug: 'sample-project',
  status: 'published',
  category: 'professional',
  featured: false,
  order: 1,
  date: '2026-05',
  aiAssisted: false,
  title: text('Sample'),
  summary: text('A sample project.'),
  role: text('Frontend Developer'),
  stack: ['React 18', 'TypeScript 5', 'Sass'],
  card: {
    title: text('Sample'),
    description: text('A sample'),
    stack: ['React', 'TypeScript'],
  },
  media: {
    image: {
      file: 'images/sample.webp',
      width: 519,
      height: 380,
      alt: text('A sample cover'),
    },
  },
  ...changes,
});

describe('validateProjects', () => {
  it('accepts a complete project', () => {
    expect(validateProjects([project()])).toHaveLength(1);
  });

  it('asks for every core technology to be in the stack', () => {
    const card = { ...project().card, stack: ['React', 'Three.js'] };

    expect(() => validateProjects([project({ card })])).toThrow(/Three\.js/);
  });

  it('asks a published project for its cover', () => {
    const media = {
      video: { url: 'https://example.com/video', title: text('A video') },
    };

    expect(() => validateProjects([project({ media })])).toThrow(
      /media\.image/,
    );
  });

  it('asks for the year and month of the project', () => {
    expect(() => validateProjects([project({ date: '05/2026' })])).toThrow(
      /YYYY-MM/,
    );
  });

  it('asks an AI assisted project to say how', () => {
    expect(() => validateProjects([project({ aiAssisted: true })])).toThrow(
      /aiUsage/,
    );
  });

  it('asks each AI tool for the model it ran with', () => {
    const aiUsage = {
      agents: [{ tool: 'Codex' }],
      purpose: text('Assisted development'),
    };

    expect(() =>
      validateProjects([project({ aiAssisted: true, aiUsage })]),
    ).toThrow(/agents\[0\]\.model/);
  });

  it('asks a gallery for more than one picture', () => {
    const media = { ...project().media, gallery: [project().media.image] };

    expect(() => validateProjects([project({ media })])).toThrow(
      /media\.gallery/,
    );
  });

  it('asks every link to say what it leads to', () => {
    const links = [{ kind: 'teaser', url: 'https://example.com/video' }];

    expect(() => validateProjects([project({ links })])).toThrow(
      /links\[0\]\.kind/,
    );
  });

  it('refuses two links to the same address', () => {
    const links = [
      { kind: 'video', url: 'https://example.com/video' },
      { kind: 'caseStudy', url: 'https://example.com/video' },
    ];

    expect(() => validateProjects([project({ links })])).toThrow(
      /links\[1\]\.url/,
    );
  });

  it('asks every award for its metals and for where it can be read', () => {
    const award = {
      festival: 'Cannes Lions',
      year: 2026,
      metals: ['bronze'],
      source: 'https://example.com/winners',
    };
    const withAward = (changes: Record<string, unknown>) =>
      validateProjects([project({ awards: [{ ...award, ...changes }] })]);

    expect(withAward({})[0].awards).toEqual([award]);
    // A merit is a level too, though not a metal.
    expect(withAward({ metals: ['merit'] })[0].awards?.[0].metals).toEqual([
      'merit',
    ]);
    expect(() => withAward({ metals: [] })).toThrow(/awards\[0\]\.metals/);
    expect(() => withAward({ metals: ['platinum'] })).toThrow(
      /awards\[0\]\.metals\[0\]/,
    );
    expect(() => withAward({ source: undefined })).toThrow(
      /awards\[0\]\.source/,
    );
  });

  it('refuses two projects with the same id', () => {
    expect(() =>
      validateProjects([project(), project({ slug: 'another-slug' })]),
    ).toThrow(/sample/);
  });
});
