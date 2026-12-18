import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '../utils/prefersReducedMotion';

/** How far from its middle, in its own sizes, the pointer still counts. */
const REACH = 2.5;

const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

/**
 * Leans an element towards the pointer. It writes `--tilt-x` and `--tilt-y`,
 * from -1 to 1, on the element; what they do is up to its styles. Nothing
 * moves on touch screens or when less motion was asked for.
 */
export const usePointerTilt = (ref: RefObject<HTMLElement | null>): void => {
  useEffect(() => {
    const element = ref.current;

    if (
      !element ||
      prefersReducedMotion() ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }

    let frame = 0;
    const lean = (event: PointerEvent) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const box = element.getBoundingClientRect();
        const x = (event.clientX - (box.left + box.width / 2)) / box.width;
        const y = (event.clientY - (box.top + box.height / 2)) / box.height;

        element.style.setProperty('--tilt-x', clamp(x / REACH).toFixed(3));
        element.style.setProperty('--tilt-y', clamp(y / REACH).toFixed(3));
      });
    };

    window.addEventListener('pointermove', lean, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', lean);
      element.style.removeProperty('--tilt-x');
      element.style.removeProperty('--tilt-y');
    };
  }, [ref]);
};
