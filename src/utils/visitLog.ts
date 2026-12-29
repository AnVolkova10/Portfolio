/**
 * One record per visit, kept up to date in a spreadsheet: what was opened,
 * how far the page was read, what was downloaded.
 *
 * It holds no name and no address. The only identifier is a random string
 * kept in the browser, which tells a returning visitor from a new one.
 */

const VISITOR_KEY = 'portfolio-visitor';
const VISITS_KEY = 'portfolio-visits';

/** How long after a change the record is sent, so changes travel together. */
const SEND_DELAY = 3000;
/** A visit that never stops changing still stops sending. */
const MAX_SENDS = 60;
/** The steps of a visit that are kept in order. */
const MAX_STEPS = 80;

/** One thing that happened: seconds into the visit, what, and to which item. */
export type Step = [seconds: number, name: string, id: string];

export interface Visit {
  id: string;
  visitor: string;
  /** 1 on the first visit from this browser, 2 on the next one… */
  visitNumber: number;
  /** A `ref` or `utm_source` in the address, else the site it came from. */
  source: string;
  device: 'phone' | 'desktop';
  /** The browser, or the app the page was opened inside, and the system. */
  browser: string;
  /** The size of the window, as `width×height`. */
  screen: string;
  /** The browser says a program is driving it, not a person. */
  automated: boolean;
  language: string;
  /** The language the page is being read in. */
  siteLanguage: string;
  timeZone: string;
  /** The city, region and country the host places the visit in. */
  city: string;
  region: string;
  country: string;
  /** The time zone of that place, to tell a clock set somewhere else. */
  placeZone: string;
  projects: string[];
  /** Seconds each project stayed open, added up over the visit. */
  projectSeconds: Record<string, number>;
  sections: string[];
  groups: string[];
  filters: string[];
  orders: string[];
  sides: string[];
  languages: string[];
  links: string[];
  showedAll: boolean;
  /** The furthest point reached, as a percentage of the page. */
  scroll: number;
  /** The language of the résumé that was downloaded, if any. */
  resume: string;
  contact: boolean;
  /** A field of the form was reached, sent or not. */
  contactStarted: boolean;
  emailCopied: boolean;
  catPets: number;
  /** The looks of the cat that were petted, and those played with. */
  catLooks: string[];
  catGames: string[];
  /** Seconds with the page in view, in the window in front. */
  seconds: number;
  /** What happened, in order. */
  steps: Step[];
}

const withItem = (list: string[], item: string): string[] =>
  item === '' || list.includes(item) ? list : [...list, item];

/** What the event changes in the visit, or nothing when it is not kept. */
const changeFor = (
  visit: Visit,
  name: string,
  id: string,
  value: number,
): Partial<Visit> | null => {
  switch (name) {
    case 'project_open':
      return id ? { projects: withItem(visit.projects, id) } : null;
    case 'project_close':
      return id
        ? {
            projectSeconds: {
              ...visit.projectSeconds,
              [id]: (visit.projectSeconds[id] ?? 0) + value,
            },
          }
        : null;
    case 'section_view':
      return { sections: withItem(visit.sections, id) };
    case 'project_group':
      return { groups: withItem(visit.groups, id) };
    case 'project_filter':
      return { filters: withItem(visit.filters, id) };
    case 'project_order':
      return { orders: withItem(visit.orders, id) };
    case 'project_show_all':
      return { showedAll: true };
    case 'side_switch':
      return { sides: withItem(visit.sides, id) };
    case 'language_switch':
      return { languages: withItem(visit.languages, id) };
    case 'link_out':
      return { links: withItem(visit.links, id) };
    case 'scroll_depth':
      return { scroll: Math.max(visit.scroll, Number(id) || 0) };
    case 'resume_download':
      return { resume: id };
    case 'contact_sent':
      return { contact: true };
    case 'email_copy':
      return { emailCopied: true };
    case 'contact_start':
      return { contactStarted: true };
    case 'cat_pet':
      return {
        catPets: visit.catPets + 1,
        catLooks: withItem(visit.catLooks, id),
      };
    case 'cat_play':
      return { catGames: withItem(visit.catGames, id) };
    default:
      return null;
  }
};

/** The visit after one more event: the same events analytics receives. */
export const noteEvent = (
  visit: Visit,
  name: string,
  id = '',
  value = 0,
): Visit => {
  const change = changeFor(visit, name, id, value);

  if (!change) {
    return visit;
  }

  const step: Step = [visit.seconds, name, value ? `${id} ${value}` : id];

  return {
    ...visit,
    ...change,
    steps:
      visit.steps.length < MAX_STEPS ? [...visit.steps, step] : visit.steps,
  };
};

/** Apps that open links in a browser of their own, by what they sign with. */
const IN_APP: [RegExp, string][] = [
  [/Instagram/, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/LinkedInApp/, 'LinkedIn'],
  [/musical_ly|Bytedance|TikTok/, 'TikTok'],
  [/Twitter/, 'X'],
  [/WhatsApp/, 'WhatsApp'],
  [/Telegram/, 'Telegram'],
  [/GSA\//, 'Google app'],
];

const BROWSERS: [RegExp, string][] = [
  [/Edg/, 'Edge'],
  [/OPR|Opera/, 'Opera'],
  [/SamsungBrowser/, 'Samsung Internet'],
  [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'],
  [/Safari/, 'Safari'],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'Mac'],
  [/Linux/, 'Linux'],
];

const firstMatch = (table: [RegExp, string][], text: string): string =>
  table.find(([pattern]) => pattern.test(text))?.[1] ?? '';

/** «Instagram · iPhone», «Chrome · Windows»: where the page is being read. */
export const describeBrowser = (userAgent: string): string =>
  [
    firstMatch(IN_APP, userAgent) || firstMatch(BROWSERS, userAgent) || 'Other',
    firstMatch(SYSTEMS, userAgent),
  ]
    .filter(Boolean)
    .join(' · ');

const randomId = (): string => Math.random().toString(36).slice(2, 10);

const readSource = (): string => {
  const params = new URLSearchParams(window.location.search);
  const named = params.get('ref') ?? params.get('utm_source');

  if (named) {
    return named.slice(0, 60);
  }

  try {
    const from = new URL(document.referrer);

    return from.host === window.location.host ? 'direct' : from.host;
  } catch {
    return 'direct';
  }
};

/** Who is visiting, as far as the browser tells, and nothing done yet. */
const newVisit = (): Visit => {
  let visitor = randomId();
  let visitNumber = 1;

  try {
    visitor = window.localStorage.getItem(VISITOR_KEY) ?? visitor;
    visitNumber = Number(window.localStorage.getItem(VISITS_KEY) ?? 0) + 1;
    window.localStorage.setItem(VISITOR_KEY, visitor);
    window.localStorage.setItem(VISITS_KEY, String(visitNumber));
  } catch {
    // Without storage every visit looks like a first one.
  }

  return {
    id: `${Date.now().toString(36)}-${randomId()}`,
    visitor,
    visitNumber,
    source: readSource(),
    device: window.matchMedia('(max-width: 768px)').matches
      ? 'phone'
      : 'desktop',
    browser: describeBrowser(navigator.userAgent),
    screen: `${window.innerWidth}×${window.innerHeight}`,
    automated: navigator.webdriver === true,
    language: navigator.language,
    siteLanguage: '',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    city: '',
    region: '',
    country: '',
    placeZone: '',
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
};

export interface VisitLog {
  note: (name: string, id?: string, value?: number) => void;
}

/** Starts the record of this visit and keeps the spreadsheet up to date. */
export const startVisitLog = (endpoint: string): VisitLog => {
  let visit = newVisit();
  let sends = 0;
  let pending: number | undefined;
  let unsent = true;

  const send = (leaving: boolean) => {
    window.clearTimeout(pending);
    pending = undefined;

    if (!unsent || sends >= MAX_SENDS) {
      return;
    }

    unsent = false;
    sends += 1;

    const body = JSON.stringify({
      ...visit,
      siteLanguage: document.documentElement.lang,
    });

    // A page on its way out can only count on a beacon to be delivered.
    if (leaving && navigator.sendBeacon?.(endpoint, body)) {
      return;
    }

    // The answer cannot be read across origins, and nothing depends on it.
    void fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      body,
    }).catch(() => undefined);
  };

  const sendSoon = () => {
    unsent = true;
    pending ??= window.setTimeout(() => send(false), SEND_DELAY);
  };

  // Looking without touching is still looking. The clock stops only when the
  // page is out of view or the window is no longer the one in front.
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && document.hasFocus()) {
      visit = { ...visit, seconds: visit.seconds + 1 };
    }
  }, 1000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      // The seconds went up since the last send, even with nothing new.
      unsent = true;
      send(true);
    }
  });

  sendSoon();

  // The city comes from the host, a moment later; the visit does not wait.
  fetch('/api/where')
    .then((response) => (response.ok ? response.json() : null))
    .then(
      (
        place: Partial<Record<'city' | 'region' | 'country' | 'zone', string>>,
      ) => {
        if (place?.country) {
          visit = {
            ...visit,
            city: String(place.city ?? '').slice(0, 60),
            region: String(place.region ?? '').slice(0, 10),
            country: String(place.country).slice(0, 10),
            placeZone: String(place.zone ?? '').slice(0, 40),
          };
          sendSoon();
        }
      },
    )
    .catch(() => undefined);

  return {
    note: (name, id, value) => {
      const next = noteEvent(visit, name, id, value);

      if (next !== visit) {
        visit = next;
        sendSoon();
      }
    },
  };
};
