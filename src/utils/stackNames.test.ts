import { describe, expect, it } from 'vitest';
import { withoutVersion } from './stackNames';

describe('withoutVersion', () => {
  it('drops the version a technology is listed with', () => {
    expect(withoutVersion('React 18')).toBe('React');
    expect(withoutVersion('TypeScript 5.9')).toBe('TypeScript');
    expect(withoutVersion('Tailwind CSS 4')).toBe('Tailwind CSS');
  });

  it('keeps a number that is part of the name', () => {
    expect(withoutVersion('Fútbol 5')).toBe('Fútbol 5');
    expect(withoutVersion('Google Analytics 4')).toBe('Google Analytics 4');
    expect(withoutVersion('AWS S3')).toBe('AWS S3');
    expect(withoutVersion('GPT-4.1')).toBe('GPT-4.1');
  });

  it('leaves names without a version as they are', () => {
    expect(withoutVersion('Three.js')).toBe('Three.js');
  });
});
