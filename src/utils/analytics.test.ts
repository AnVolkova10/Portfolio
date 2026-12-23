import { afterEach, describe, expect, it } from 'vitest';
import { startAnalytics, track } from './analytics';

describe('analytics', () => {
  afterEach(() => {
    delete window.dataLayer;
    delete window.gtag;
  });

  it('stays silent outside the published site', () => {
    startAnalytics();
    track('project_open', { content_id: 'any' });

    expect(window.dataLayer).toBeUndefined();
    expect(window.gtag).toBeUndefined();
    expect(
      document.querySelector('script[src*="googletagmanager"]'),
    ).toBeNull();
  });
});
