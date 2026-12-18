import { useEffect, useRef } from 'react';
import { useScrollFrame } from '../../hooks/useScrollFrame';
import {
  EYES,
  GAZES,
  LID,
  PIXEL_BODY,
  PIXEL_COLOURS,
  PIXEL_COLUMNS,
  PIXEL_ROWS,
  PIXEL_TAILS,
} from './pixelCat';

/** How far the page moves between two places of the tail. */
const SCROLL_STEP = 26;
/** How long she keeps her eyes shut when she is petted. */
const HAPPY_MS = 900;

interface Run {
  x: number;
  y: number;
  width: number;
  colour: string;
}

/** The rows as rectangles: one for each stretch of the same colour. */
const runs = (rows: string[], left = 0, top = 0): Run[] =>
  rows.flatMap((row, y) => {
    const found: Run[] = [];

    [...row].forEach((letter, x) => {
      const colour = PIXEL_COLOURS[letter];
      const last = found.at(-1);

      if (!colour) {
        return;
      }

      if (last && last.colour === colour && last.x + last.width === x + left) {
        last.width += 1;
      } else {
        found.push({ x: x + left, y: y + top, width: 1, colour });
      }
    });

    return found;
  });

const Pixels = ({ of }: { of: Run[] }) =>
  of.map((run) => (
    <rect
      key={`${run.x}-${run.y}`}
      x={run.x}
      y={run.y}
      width={run.width}
      height={1}
      fill={run.colour}
    />
  ));

/** The same pixels on both of her eyes. */
const OnEyes = ({ rows, className }: { rows: string[]; className: string }) => (
  <g className={className}>
    <Pixels of={runs(rows, EYES.left, EYES.top)} />
    <Pixels of={runs(rows, EYES.right, EYES.top)} />
  </g>
);

const BODY = runs(PIXEL_BODY);
const TAILS = PIXEL_TAILS.map((tail) => runs(tail));

interface RavennaPixelProps {
  /** How many times she was petted: each one shuts her eyes for a moment. */
  petted?: number;
}

/**
 * Ravenna in pixels. She answers to the scroll: her tail moves a place every
 * few steps of the page, and her eyes drop to follow it down.
 */
export const RavennaPixel = ({ petted = 0 }: RavennaPixelProps) => {
  const spriteRef = useRef<SVGSVGElement>(null);

  useScrollFrame(() => {
    const sprite = spriteRef.current;

    if (sprite) {
      sprite.dataset.tail = String(
        Math.floor(window.scrollY / SCROLL_STEP) % TAILS.length,
      );
      sprite.dataset.eyes = window.scrollY > SCROLL_STEP * 2 ? 'down' : 'up';
    }
  });

  useEffect(() => {
    const sprite = spriteRef.current;

    if (!sprite || !petted) {
      return;
    }

    sprite.dataset.happy = 'true';

    const timer = window.setTimeout(() => {
      delete sprite.dataset.happy;
    }, HAPPY_MS);

    return () => window.clearTimeout(timer);
  }, [petted]);

  return (
    <svg
      className='ravenna__pixel'
      viewBox={`0 0 ${PIXEL_COLUMNS} ${PIXEL_ROWS}`}
      shapeRendering='crispEdges'
      data-tail='0'
      data-eyes='up'
      ref={spriteRef}
    >
      {TAILS.map((tail, place) => (
        <g className={`ravenna__tail ravenna__tail--${place}`} key={place}>
          <Pixels of={tail} />
        </g>
      ))}
      <Pixels of={BODY} />
      <OnEyes rows={GAZES.up} className='ravenna__gaze ravenna__gaze--up' />
      <OnEyes rows={GAZES.down} className='ravenna__gaze ravenna__gaze--down' />
      {/* Her eyelids: they close for a frame now and then. */}
      <OnEyes rows={LID} className='ravenna__lids' />
    </svg>
  );
};
