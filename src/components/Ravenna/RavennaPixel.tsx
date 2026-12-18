import { useRef } from 'react';
import { useScrollFrame } from '../../hooks/useScrollFrame';

/** Ravenna in 22 by 26 pixels. A letter is a colour; a dot is nothing. */
const BODY = [
  '.k.k...........k......',
  '.kkk..........kkk.....',
  '.kpkk.......kkpkkk....',
  '.kppkk.....kkppkk.....',
  '.kpppkkkkkkkkpppk.....',
  '.kkkkkkkkkkkkkkkk.....',
  'kkkkkkkkkkkkkkkkkk....',
  'kkyyyykkkkkkyyyykk....',
  'kyyyyyykkkkyyyyyyk....',
  'kybyyyykkkkyyyyyyk....',
  'kkyyybkknnkkyyyykk....',
  'wkkkkkkkknkkkkkkkw....',
  '.kkkkkkkkkkkkkkkk.....',
  '..kkkkkkkkkkkkkk......',
  '...kkkkkkkkkkkk.......',
  '...kkkkkkkkkkkk.......',
  '..kkkkkkkkkkkkkk......',
  '..kkkkkkkkkkkkkk......',
  '.kkkkkkkkkkkkkkkk.....',
  '.kkkkkkkkkkkkkkkk.....',
  '.kkkkkkkkkkkkkkkk.....',
  '.kkkkkkkkkkkkkkkk.....',
  '.kkkkdkkkkkkdkkkk.....',
  '.kkkkdkkkkkkdkkkk.....',
  '.kkkkdkkkkkkdkkkk.....',
  '..kkk.kkk..kkk.kkk....',
];

/** Where her tail is in each frame: the last six columns, from row 12 down. */
const TAILS = [
  [
    '...kk.',
    '..kkkk',
    '..kkkk',
    '...kkk',
    '...kkk',
    '...kkk',
    '..kkk.',
    '..kkk.',
    '.kkk..',
    'kkkk..',
    'kkk...',
    'kk....',
  ],
  [
    '......',
    '......',
    '......',
    '....kk',
    '...kkk',
    '...kkk',
    '...kkk',
    '..kkk.',
    '.kkkk.',
    'kkkk..',
    'kkk...',
    'kk....',
  ],
  [
    '......',
    '......',
    '......',
    '......',
    '......',
    '......',
    '......',
    '.....k',
    '...kkk',
    '.kkkkk',
    'kkkkk.',
    'kk....',
  ],
];

const COLOURS: Record<string, string> = {
  k: '#2b2733',
  d: '#131017',
  p: '#e25a78',
  n: '#e25a78',
  y: '#f4c531',
  b: '#7a4318',
  w: '#cfc9d6',
};

const COLUMNS = BODY[0].length;
const TAIL_ROW = 12;
const TAIL_COLUMN = COLUMNS - 6;
/** How far the page moves between two frames of the tail. */
const SCROLL_STEP = 26;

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
      const colour = COLOURS[letter];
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

/** Her slits, as two pixels by two, at a row of each eye. */
const Slits = ({ row, className }: { row: number; className: string }) => (
  <g className={className} fill='#160d10'>
    <rect x={3} y={row} width={2} height={2} />
    <rect x={13} y={row} width={2} height={2} />
  </g>
);

/**
 * Ravenna in pixels. She answers to the scroll: her tail moves a frame every
 * few steps of the page, and her eyes drop to follow it down.
 */
export const RavennaPixel = () => {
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

  return (
    <svg
      className='ravenna__pixel'
      viewBox={`0 0 ${COLUMNS} ${BODY.length}`}
      shapeRendering='crispEdges'
      data-tail='0'
      data-eyes='up'
      ref={spriteRef}
    >
      <Pixels of={runs(BODY)} />
      {TAILS.map((tail, frame) => (
        <g className={`ravenna__tail ravenna__tail--${frame}`} key={frame}>
          <Pixels of={runs(tail, TAIL_COLUMN, TAIL_ROW)} />
        </g>
      ))}
      <Slits row={8} className='ravenna__slits ravenna__slits--up' />
      <Slits row={9} className='ravenna__slits ravenna__slits--down' />
      {/* Her eyelids: they close for a frame now and then. */}
      <g className='ravenna__lids' fill={COLOURS.k}>
        <rect x={1} y={7} width={6} height={4} />
        <rect x={11} y={7} width={6} height={4} />
      </g>
    </svg>
  );
};
