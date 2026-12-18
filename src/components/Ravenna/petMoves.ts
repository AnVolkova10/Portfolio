import type { Look } from './looks';

/** How the whole of her moves when she is petted, in one of her looks. */
interface PetMove {
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
}

const move = (
  frames: Keyframe[],
  duration: number,
  easing = 'ease-out',
): PetMove => ({ frames, options: { duration, easing } });

/**
 * Each look answers a pet with a move of its own, that goes with what it is
 * made of: the sprite hops in steps, the metal wobbles, the card is flicked.
 * What happens inside the look (a stamp, a ripple, a roll of the die) is
 * the look's own business; this is only how her picture moves on the page.
 */
export const PET_MOVES: Record<Look, PetMove> = {
  // A sprite has no in-betweens: she hops, a frame at a time.
  pixel: move(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-10px)' },
      { transform: 'translateY(-14px)' },
      { transform: 'translateY(-6px)' },
      { transform: 'translateY(0)' },
    ],
    420,
    'steps(4, end)',
  ),
  // She leans into the hand.
  solid: move(
    [
      { transform: 'rotate(0) scale(1)' },
      { transform: 'rotate(-3deg) scale(1.03)' },
      { transform: 'rotate(2deg) scale(1.01)' },
      { transform: 'rotate(0) scale(1)' },
    ],
    600,
  ),
  // Dust swells and settles.
  particles: move(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.06)' },
      { transform: 'scale(0.99)' },
      { transform: 'scale(1)' },
    ],
    900,
    'ease-in-out',
  ),
  // The carriage of a typewriter: across by letters, and back in one go.
  code: move(
    [
      { transform: 'translateX(0)', easing: 'steps(4, end)' },
      { transform: 'translateX(14px)', offset: 0.65, easing: 'ease-in' },
      { transform: 'translateX(0)' },
    ],
    520,
    'linear',
  ),
  // The stamp comes down on the sheet.
  blueprint: move(
    [
      { transform: 'scale(1) rotate(0)' },
      { transform: 'scale(0.955) rotate(-0.6deg)', offset: 0.22 },
      { transform: 'scale(1.012) rotate(0.3deg)', offset: 0.55 },
      { transform: 'scale(1) rotate(0)' },
    ],
    480,
  ),
  // Blocks land: down, and a small bounce.
  voxel: move(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(9px)', offset: 0.3 },
      { transform: 'translateY(-4px)', offset: 0.6 },
      { transform: 'translateY(2px)', offset: 0.8 },
      { transform: 'translateY(0)' },
    ],
    640,
  ),
  // Paper folds shut and opens.
  facet: move(
    [
      { transform: 'perspective(700px) rotateY(0)' },
      { transform: 'perspective(700px) rotateY(-38deg)', offset: 0.35 },
      { transform: 'perspective(700px) rotateY(12deg)', offset: 0.7 },
      { transform: 'perspective(700px) rotateY(0)' },
    ],
    700,
    'ease-in-out',
  ),
  // Liquid metal wobbles like a drop.
  chrome: move(
    [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.07, 0.93)', offset: 0.2 },
      { transform: 'scale(0.95, 1.05)', offset: 0.45 },
      { transform: 'scale(1.03, 0.98)', offset: 0.7 },
      { transform: 'scale(1, 1)' },
    ],
    760,
    'ease-in-out',
  ),
  // The camera punches in on what it found, holds, and lets go.
  vision: move(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.07)', offset: 0.18 },
      { transform: 'scale(1.07)', offset: 0.7 },
      { transform: 'scale(1)' },
    ],
    800,
  ),
  // A bad signal: the picture slips sideways, in jumps.
  hologram: move(
    [
      { transform: 'translateX(0) skewX(0)' },
      { transform: 'translateX(-9px) skewX(7deg)' },
      { transform: 'translateX(7px) skewX(-5deg)' },
      { transform: 'translateX(-3px) skewX(2deg)' },
      { transform: 'translateX(0) skewX(0)' },
    ],
    360,
    'steps(4, end)',
  ),
  // Warmth spreads slowly.
  thermal: move(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.045)', offset: 0.4 },
      { transform: 'scale(1)' },
    ],
    1300,
    'ease-in-out',
  ),
  // A purr is a tremor: small and fast.
  waves: move(
    Array.from({ length: 13 }, (_, step) => ({
      transform: `translateY(${step === 12 ? 0 : (step % 2 ? 2.2 : -2.2) * (1 - step / 12)}px)`,
    })),
    620,
    'linear',
  ),
  // The camera moves in on her, slowly, and back.
  noir: move(
    [
      { transform: 'scale(1) translateY(0)' },
      { transform: 'scale(1.06) translateY(1.5%)', offset: 0.55 },
      { transform: 'scale(1) translateY(0)' },
    ],
    1500,
    'ease-in-out',
  ),
  // In the dark she only bows her head a little, slowly.
  torch: move(
    [
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(5px) rotate(1.2deg)', offset: 0.45 },
      { transform: 'translateY(0) rotate(0)' },
    ],
    1100,
    'ease-in-out',
  ),
  // The press comes down a little off, and lifts.
  halftone: move(
    [
      { transform: 'translate(0, 0)' },
      { transform: 'translate(3px, 4px)', offset: 0.18 },
      { transform: 'translate(3px, 4px)', offset: 0.5 },
      { transform: 'translate(0, 0)' },
    ],
    420,
  ),
  // A card flicked on the table.
  card: move(
    [
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-16px) rotate(4deg)', offset: 0.3 },
      { transform: 'translateY(3px) rotate(-1.5deg)', offset: 0.72 },
      { transform: 'translateY(0) rotate(0)' },
    ],
    560,
  ),
};
