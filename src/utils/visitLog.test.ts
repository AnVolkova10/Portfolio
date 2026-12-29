import { describe, expect, it } from 'vitest';
import { describeBrowser, noteEvent, type Visit } from './visitLog';

const visit: Visit = {
  id: 'abc-123',
  visitor: 'someone',
  visitNumber: 1,
  source: 'direct',
  device: 'desktop',
  language: 'es-AR',
  siteLanguage: 'es',
  city: '',
  region: '',
  country: '',
  placeZone: '',
  timeZone: 'America/Argentina/Buenos_Aires',
  browser: 'Chrome · Windows',
  screen: '1280×720',
  automated: false,
  projects: [],
  projectSeconds: {},
  sections: [],
  groups: [],
  filters: [],
  orders: [],
  sides: [],
  languages: [],
  links: [],
  showedAll: false,
  scroll: 0,
  resume: '',
  contact: false,
  contactStarted: false,
  emailCopied: false,
  catPets: 0,
  catLooks: [],
  catGames: [],
  seconds: 0,
  steps: [],
};

describe('noteEvent', () => {
  it('lists each opened project once', () => {
    const twice = ['one', 'two', 'one'].reduce(
      (current, id) => noteEvent(current, 'project_open', id),
      visit,
    );

    expect(twice.projects).toEqual(['one', 'two']);
  });

  it('keeps the furthest point of the page', () => {
    const down = noteEvent(
      noteEvent(visit, 'scroll_depth', '75'),
      'scroll_depth',
      '50',
    );

    expect(down.scroll).toBe(75);
  });

  it('records the résumé, the form and the show-all button', () => {
    const busy = ['resume_download', 'contact_sent', 'project_show_all'].reduce(
      (current, name) => noteEvent(current, name, 'en'),
      visit,
    );

    expect(busy).toMatchObject({
      resume: 'en',
      contact: true,
      showedAll: true,
    });
  });

  it('adds up how long each project stayed open and keeps the steps in order', () => {
    const read = [
      ['project_open', 'one', 0],
      ['project_close', 'one', 20],
      ['project_open', 'one', 0],
      ['project_close', 'one', 15],
    ].reduce(
      (current, [name, id, value]) =>
        noteEvent(current, String(name), String(id), Number(value)),
      visit,
    );

    expect(read.projectSeconds).toEqual({ one: 35 });
    expect(read.steps.map(([, name, id]) => `${name} ${id}`)).toEqual([
      'project_open one',
      'project_close one 20',
      'project_open one',
      'project_close one 15',
    ]);
  });

  it('returns the same visit for an event it does not keep', () => {
    expect(noteEvent(visit, 'something_else', 'x')).toBe(visit);
    expect(noteEvent(visit, 'project_open', '')).toBe(visit);
  });
});

describe('the cat', () => {
  it('counts every pet and lists each look once', () => {
    const fond = ['pixel', 'hologram', 'pixel'].reduce(
      (current, look) => noteEvent(current, 'cat_pet', look),
      visit,
    );

    expect(fond.catPets).toBe(3);
    expect(fond.catLooks).toEqual(['pixel', 'hologram']);
    expect(noteEvent(fond, 'cat_play', 'code').catGames).toEqual(['code']);
  });
});

describe('describeBrowser', () => {
  it('names the app when the page is opened inside one', () => {
    expect(
      describeBrowser(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 360.0.0.30.90',
      ),
    ).toBe('Instagram · iPhone');
    expect(
      describeBrowser(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36 [LinkedInApp]',
      ),
    ).toBe('LinkedIn · Android');
  });

  it('names the browser and the system otherwise', () => {
    expect(
      describeBrowser(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
      ),
    ).toBe('Edge · Windows');
    expect(
      describeBrowser(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
      ),
    ).toBe('Safari · Mac');
  });
});
