import type { RefObject } from 'react';
import { useScrollFrame } from '../../hooks/useScrollFrame';

/** Below this much room above the contact section, the line is gone. */
const END_ROOM = 150;

/**
 * The contact section is the same on both sides, so the line ends where it
 * begins. This tells the handle how far that section has come into the
 * window (`--cut`), and when there is no room left for the line at all.
 */
export const useContactCut = (
  handleRef: RefObject<HTMLElement | null>,
): void => {
  useScrollFrame(() => {
    const handle = handleRef.current;
    const contact = document.getElementById('connect');

    if (!handle) {
      return;
    }

    const height = window.innerHeight;
    const cut = contact
      ? Math.min(
          Math.max(height - contact.getBoundingClientRect().top, 0),
          height,
        )
      : 0;

    handle.style.setProperty('--cut', `${cut}px`);
    handle.dataset.cut = String(cut > 0);
    handle.dataset.ended = String(height - cut < END_ROOM);
  });
};
