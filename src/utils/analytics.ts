import { startVisitLog, type VisitLog } from './visitLog';

/**
 * What the published site measures, and where it goes: Google Analytics 4
 * for the totals and a spreadsheet with one record per visit.
 *
 * Nothing is sent from a local run, from the tests, from an automated
 * browser, or from a browser that opened the site once with `?analytics=off`
 * (undone with `?analytics=on`).
 */

/** The measurement ID is public: it travels in every request the page makes. */
const MEASUREMENT_ID = import.meta.env.VITE_GA_ID ?? 'G-D69XCEJXB7';

/** The web app that writes the spreadsheet. */
const VISIT_LOG_URL =
  import.meta.env.VITE_VISIT_LOG_URL ??
  'https://script.google.com/macros/s/AKfycbzsp4LGKxhgwtZI3chOd6u4hAqjKy0Xp7ZRzk4FCW18HohnIpImfHpH9GANw-7SjH1P/exec';

const OPT_OUT_KEY = 'portfolio-analytics-off';

/** The points of the page worth knowing a visit reached. */
const SCROLL_MARKS = [25, 50, 75, 100];

interface EventParams {
  /** What kind of thing the event is about: a project group, a filter… */
  content_type?: string;
  /** Which one. */
  content_id?: string;
  /** How much of it, where the event has an amount: seconds, mostly. */
  value?: number;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let started = false;
let visitLog: VisitLog | undefined;

/** Reads the switch in the address, keeps it for later visits, and answers. */
const optedOut = (): boolean => {
  try {
    const choice = new URLSearchParams(window.location.search).get('analytics');

    if (choice === 'off') {
      window.localStorage.setItem(OPT_OUT_KEY, '1');
    } else if (choice === 'on') {
      window.localStorage.removeItem(OPT_OUT_KEY);
    }

    return window.localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    // Without storage the choice cannot be remembered: measure as usual.
    return false;
  }
};

const loadGoogleAnalytics = (): void => {
  window.dataLayer = window.dataLayer ?? [];
  // gtag.js reads the `arguments` object itself: an array copy is ignored.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', MEASUREMENT_ID);

  const script = document.createElement('script');

  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
};

/** Sends one event; does nothing while analytics is not running. */
export const track = (name: string, params: EventParams = {}): void => {
  if (!started) {
    return;
  }

  window.gtag?.('event', name, params);
  visitLog?.note(name, params.content_id, params.value);
};

/** Reports each mark of the page the first time the visit reaches it. */
const watchScroll = (): void => {
  const left = [...SCROLL_MARKS];

  const check = () => {
    const page = document.documentElement;
    const reached =
      ((window.scrollY + window.innerHeight) / page.scrollHeight) * 100;

    // A point short of the end is the end: pages rarely land on the pixel.
    while (left.length > 0 && reached >= Math.min(left[0], 99)) {
      track('scroll_depth', {
        content_type: 'percent',
        content_id: String(left.shift()),
      });
    }

    if (left.length === 0) {
      window.removeEventListener('scroll', check);
    }
  };

  window.addEventListener('scroll', check, { passive: true });
};

/** Reports each section of the page the first time it comes into view. */
const watchSections = (triesLeft = 40): void => {
  if (!('IntersectionObserver' in window)) {
    return;
  }

  const sections = document.querySelectorAll('[data-section][id]');

  // The page is drawn a moment after this starts: wait for it, not forever.
  if (sections.length === 0) {
    if (triesLeft > 0) {
      window.setTimeout(() => watchSections(triesLeft - 1), 250);
    }

    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          track('section_view', {
            content_type: 'section',
            content_id: entry.target.id,
          });
        }
      });
    },
    // A section counts once a fair strip of it is on screen.
    { rootMargin: '-30% 0px -30% 0px' },
  );

  sections.forEach((section) => observer.observe(section));
};

/** Reports the links that leave the site, by where they go. */
const watchLinksOut = (): void => {
  document.addEventListener('click', (event) => {
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[href]')
        : null;

    if (!link) {
      return;
    }

    if (link.protocol === 'mailto:') {
      track('link_out', { content_type: 'link', content_id: 'mailto' });
    } else if (
      /^https?:$/.test(link.protocol) &&
      link.host !== window.location.host
    ) {
      track('link_out', {
        content_type: 'link',
        content_id: `${link.host}${link.pathname}`.slice(0, 80),
      });
    }
  });
};

export const startAnalytics = (): void => {
  const nothingToFeed = !MEASUREMENT_ID && !VISIT_LOG_URL;

  if (
    started ||
    !import.meta.env.PROD ||
    nothingToFeed ||
    navigator.webdriver ||
    optedOut()
  ) {
    return;
  }

  started = true;

  if (MEASUREMENT_ID) {
    loadGoogleAnalytics();
  }

  if (VISIT_LOG_URL) {
    visitLog = startVisitLog(VISIT_LOG_URL);
  }

  watchScroll();
  watchLinksOut();
  watchSections();
};
