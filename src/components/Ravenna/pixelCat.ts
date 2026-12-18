/**
 * Ravenna in pixels, worked out and not typed in: her shapes are a few
 * rounded lumps, lit from the top left and coloured with five blacks, with
 * the pixels of two tones mixed in a pattern where one meets the other. Her
 * face, her whiskers and what is hers alone go on top by hand: the nick in
 * her right ear and the two brown specks in the eye under it (the left of
 * the picture).
 *
 * A letter is a colour; a dot is nothing.
 */

export const PIXEL_COLUMNS = 48;
export const PIXEL_ROWS = 52;

export const PIXEL_COLOURS: Record<string, string> = {
  // Her blacks, from the deepest to the one the light picks out.
  o: '#110e15',
  d: '#1d1a24',
  k: '#2a2632',
  l: '#3b3547',
  h: '#574e68',
  // Ears and nose.
  p: '#e25a78',
  q: '#a93a58',
  // Eyes: light amber, amber, deep amber, the slit, the glint, the specks.
  Y: '#ffd84f',
  y: '#f3b72c',
  a: '#c9831a',
  s: '#150c10',
  W: '#fff6dc',
  b: '#7a4318',
  // Whiskers.
  w: '#aaa3b6',
};

/** Where her eyes are: the left of each, and the row of their top. */
export const EYES = { left: 10, right: 23, top: 14 };

type Grid = string[][];

/** A rounded lump of her, seen from the front. */
interface Lump {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** How far it comes out towards whoever looks. */
  depth: number;
  /** How far forward it sits: the one in front hides the others. */
  base: number;
  /** How many tufts of fur its edge has, around it. */
  tufts?: number;
  /** Squarer than round: a leg. */
  square?: boolean;
}

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const TONES = ['d', 'k', 'l', 'h'];
/** Where the light comes from: the top left, and a little from the front. */
const LIGHT = [-0.52, -0.66, 0.54];

const blank = (): Grid =>
  Array.from({ length: PIXEL_ROWS }, () =>
    Array.from({ length: PIXEL_COLUMNS }, () => '.'),
  );

/** A wave of points: the tufts on the edge of a lump. */
const teeth = (turn: number): number =>
  Math.abs(((turn / Math.PI) % 2) - 1) * 2 - 1;

/** How far out a lump comes at a place, or nothing where it is not. */
const heightOf = (lump: Lump, x: number, y: number): number | null => {
  const dx = (x - lump.x) / lump.rx;
  const dy = (y - lump.y) / lump.ry;
  let far = lump.square ? dx ** 4 + dy ** 4 : dx * dx + dy * dy;

  if (lump.tufts) {
    far /= (1 + 0.09 * teeth(Math.atan2(dy, dx) * lump.tufts)) ** 2;
  }

  return far >= 1 ? null : lump.base + lump.depth * Math.sqrt(1 - far);
};

/** The lump in front at a place, and how far out it comes there. */
const front = (
  lumps: Lump[],
  x: number,
  y: number,
): { lump: Lump; height: number } | null => {
  let found: { lump: Lump; height: number } | null = null;

  lumps.forEach((lump) => {
    const height = heightOf(lump, x, y);

    if (height !== null && (!found || height > found.height)) {
      found = { lump, height };
    }
  });

  return found;
};

/** Paints lumps on a grid: each pixel, the black that the light gives it. */
const paint = (grid: Grid, lumps: Lump[], skip?: Grid): void => {
  for (let row = 0; row < PIXEL_ROWS; row += 1) {
    for (let column = 0; column < PIXEL_COLUMNS; column += 1) {
      const x = column + 0.5;
      const y = row + 0.5;
      const here = front(lumps, x, y);

      if (!here || (skip && skip[row][column] !== '.')) {
        continue;
      }

      const { lump, height } = here;
      // The slope of the lump: past its edge it falls away.
      const fall = lump.base - lump.depth * 0.6;
      const across =
        (heightOf(lump, x + 0.5, y) ?? fall) -
        (heightOf(lump, x - 0.5, y) ?? fall);
      const down =
        (heightOf(lump, x, y + 0.5) ?? fall) -
        (heightOf(lump, x, y - 0.5) ?? fall);
      const size = Math.hypot(across, down, 1);
      const lit =
        (-across * LIGHT[0] - down * LIGHT[1] + LIGHT[2]) / size +
        (height - lump.base) * 0.004;
      const mixed = lit * 3.5 - 0.72 + (BAYER[row % 4][column % 4] / 16 - 0.5);

      grid[row][column] = TONES[Math.max(0, Math.min(3, Math.floor(mixed)))];
    }
  }
};

/** Puts hand-made pixels on a grid; a dot leaves what is under it. */
const stamp = (grid: Grid, rows: string[], left: number, top: number): void => {
  rows.forEach((line, y) => {
    [...line].forEach((letter, x) => {
      if (letter !== '.' && grid[top + y]?.[left + x] !== undefined) {
        grid[top + y][left + x] = letter === '_' ? '.' : letter;
      }
    });
  });
};

const put = (grid: Grid, letter: string, spots: [number, number][]): void => {
  spots.forEach(([x, y]) => {
    if (grid[y]?.[x] !== undefined) {
      grid[y][x] = letter;
    }
  });
};

/** A row of round lumps along a bend: her tail. */
const along = (
  points: [number, number][],
  thick: (share: number) => number,
): Lump[] => {
  const lumps: Lump[] = [];
  const steps = 26;

  for (let step = 0; step <= steps; step += 1) {
    const share = step / steps;
    // A bend through three points.
    const [from, by, to] = points;
    const x =
      (1 - share) ** 2 * from[0] +
      2 * (1 - share) * share * by[0] +
      share ** 2 * to[0];
    const y =
      (1 - share) ** 2 * from[1] +
      2 * (1 - share) * share * by[1] +
      share ** 2 * to[1];

    lumps.push({
      x,
      y,
      rx: thick(share),
      ry: thick(share),
      depth: 3,
      base: 0,
      tufts: 9,
    });
  }

  return lumps;
};

const HEAD: Lump = { x: 20, y: 17, rx: 12.6, ry: 10, depth: 9, base: 12 };
const BODY: Lump[] = [
  // Her body, her chest, her haunches.
  { x: 20, y: 39.5, rx: 12, ry: 13.5, depth: 8, base: 2, tufts: 22 },
  { x: 20, y: 31.5, rx: 9.4, ry: 7.5, depth: 7, base: 5, tufts: 14 },
  { x: 10, y: 44.5, rx: 5.6, ry: 6.4, depth: 5, base: 6 },
  { x: 30, y: 44.5, rx: 5.6, ry: 6.4, depth: 5, base: 6 },
  // Front legs and the four paws.
  { x: 17, y: 43.5, rx: 2.9, ry: 7.6, depth: 4, base: 10, square: true },
  { x: 23, y: 43.5, rx: 2.9, ry: 7.6, depth: 4, base: 10, square: true },
  { x: 16.6, y: 49.6, rx: 3.5, ry: 2.3, depth: 3, base: 12 },
  { x: 23.4, y: 49.6, rx: 3.5, ry: 2.3, depth: 3, base: 12 },
  { x: 9.6, y: 50, rx: 3.9, ry: 1.9, depth: 2, base: 9 },
  { x: 30.4, y: 50, rx: 3.9, ry: 1.9, depth: 2, base: 9 },
  // Her head, and the fur of her cheeks.
  HEAD,
  { x: 9, y: 21.5, rx: 4.3, ry: 3.6, depth: 4, base: 11, tufts: 7 },
  { x: 31, y: 21.5, rx: 4.3, ry: 3.6, depth: 4, base: 11, tufts: 7 },
  // Her muzzle.
  { x: 20, y: 23.2, rx: 4.6, ry: 2.9, depth: 2.4, base: 20.4 },
];

/** Her ears, a row at a time: fur, the pink inside and the hair over it. */
const EAR_LEFT = [
  '..hl.......',
  '..hlk......',
  '.hlkkk.....',
  '.hkpkkk....',
  '__kppkkk...',
  '___pppkkk..',
  '.hkqpppkkk.',
  'hlkqqpppkkk',
  'hlkkqqpplkk',
  'hlkklqqlkkk',
  'lkkkklkkkkk',
  'kkkkkkkkkkk',
];
const EAR_RIGHT = [
  '.......kd..',
  '......kkd..',
  '.....kkkdd.',
  '....kkkpkd.',
  '...kkkppkd.',
  '..kkkpppkdd',
  '.kkkpppqkkd',
  'kkkpppqqkkd',
  'kklppqqkkkd',
  'kkklqqlkkkd',
  'kkkklkkkkkd',
  'kkkkkkkkkkk',
];

/** An eye, lit from above: lighter amber at the top, deeper under. */
const EYE = [
  '.ooooo.',
  'oYYYYYo',
  'YYYYYYY',
  'yYYYYYy',
  'yyyyyyy',
  'ayyyyya',
  '.aaaaa.',
];

/** What her eyes show when she looks ahead, and when she looks down. */
export const GAZES: Record<'up' | 'down', string[]> = {
  up: ['.......', '.WWs...', '.W.s...', '...s...', '...s...', '...s...'],
  down: ['.......', '.......', '.WWs...', '.W.s...', '...s...', '...s...'],
};

/** Her eyes shut: fur over them, and the line of the lashes. */
export const LID = [
  'kkkkkkk',
  'kkkkkkk',
  'kkkkkkk',
  'okkkkko',
  'doooood',
  'kdddddk',
  'kkkkkkk',
];

const body = (): Grid => {
  const grid = blank();

  paint(grid, BODY);

  // Ears over the head; the left one of the picture is the torn one.
  // The nick is in its rows: a bite out of its outer edge.
  stamp(grid, EAR_LEFT, 6, 0);
  stamp(grid, EAR_RIGHT, 23, 0);

  // The shade the head throws on her chest, and the lines of her legs.
  for (let column = 12; column <= 28; column += 1) {
    const under = 26 + Math.round(((column - 20) / 8) ** 2 * -2.2);

    if (grid[under]?.[column] && grid[under][column] !== '.') {
      grid[under][column] = 'o';
      grid[under + 1][column] = column % 2 ? 'd' : 'o';
    }
  }

  for (let row = 38; row <= 50; row += 1) {
    grid[row][20] = 'o';

    if (row > 40 && row < 49) {
      grid[row][13] = 'o';
      grid[row][26] = 'o';
    }
  }

  // Toes.
  put(grid, 'o', [
    [15, 50],
    [17, 50],
    [22, 50],
    [24, 50],
    [8, 50],
    [10, 50],
    [29, 50],
    [31, 50],
  ]);

  // The long fur of her chest: strokes that fall from under her chin.
  [
    [14, 30, 2],
    [16, 29, 3],
    [18, 31, 2],
    [19, 28, 2],
    [22, 30, 3],
    [24, 29, 2],
    [26, 31, 2],
    [17, 34, 2],
    [21, 34, 2],
    [23, 35, 2],
  ].forEach(([column, row, long]) => {
    for (let step = 0; step < long; step += 1) {
      grid[row + step][column] = 'l';
    }
  });

  // Her eyes, without what they look at.
  stamp(grid, EYE, EYES.left, EYES.top);
  stamp(grid, EYE, EYES.right, EYES.top);
  // The two brown specks, in the eye on the left of the picture.
  put(grid, 'b', [
    [EYES.left + 1, EYES.top + 4],
    [EYES.left + 2, EYES.top + 5],
  ]);

  // Nose and mouth.
  stamp(grid, ['pppp', '.qq.', '.oo.', 'o..o'], 18, 21);
  put(grid, 'o', [
    [16, 24],
    [17, 25],
    [22, 25],
    [23, 24],
  ]);

  // Whiskers: three on each side, past the fur of her cheeks.
  [-1, 1].forEach((side) => {
    const from = side < 0 ? 12 : 27;

    for (let step = 0; step < 11; step += 1) {
      const column = from + side * step;

      if (step < 9) {
        put(grid, 'w', [[column, 21 - Math.round(step * 0.3)]]);
      }

      put(grid, 'w', [[column - side, 23]]);

      if (step < 8) {
        put(grid, 'w', [[column, 25 + Math.round(step * 0.34)]]);
      }
    }
  });

  return grid;
};

const lines = (grid: Grid): string[] => grid.map((row) => row.join(''));

/** Her body: everything but her tail and what her eyes look at. */
export const PIXEL_BODY = lines(body());

/**
 * Her tail, in each place it can be: it comes round from behind her, on the
 * right of the picture, and its tip goes from side to side.
 */
export const PIXEL_TAILS = [
  [43.5, 26.5],
  [41, 26],
  [38.5, 27],
  [41, 26],
].map(([tipX, tipY]) => {
  const grid = blank();

  paint(
    grid,
    along(
      [
        [30, 48],
        [45.5, 48],
        [tipX, tipY],
      ],
      (share) => 2.5 + Math.sin(share * Math.PI) * 0.9,
    ),
    body(),
  );

  return lines(grid);
});
