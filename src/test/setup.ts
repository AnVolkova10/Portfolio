import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// What the page asks of a browser that jsdom does not have. Tests run with
// reduced motion: nothing here waits for an animation.

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

// A storage of its own: the one of the test runner is not the browser's.
const stored = new Map<string, string>();

Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) =>
      void stored.set(key, String(value)),
    removeItem: (key: string) => void stored.delete(key),
    clear: () => stored.clear(),
    key: (index: number) => [...stored.keys()][index] ?? null,
    get length() {
      return stored.size;
    },
  } satisfies Storage,
});

window.matchMedia = (query: string): MediaQueryList => ({
  matches: query.includes('prefers-reduced-motion'),
  media: query,
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
});

window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// The measures the styles keep on the root element. No stylesheet is loaded
// here, so the tests state them.
document.documentElement.style.setProperty('--edge', '30px');
document.documentElement.style.setProperty('--wipe-time', '0.7s');
document.documentElement.style.setProperty('--tablet', '860px');

window.scrollTo = vi.fn();
window.scrollBy = vi.fn();

Element.prototype.animate = () =>
  ({
    finished: Promise.resolve(),
    cancel: vi.fn(),
    finish: vi.fn(),
    addEventListener: vi.fn(),
  }) as unknown as Animation;

// jsdom knows the dialog element but not how to open it as a modal.
HTMLDialogElement.prototype.showModal ??= function showModal(
  this: HTMLDialogElement,
) {
  this.open = true;
};

HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
