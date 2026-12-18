import type { Locale } from '../../../../types/project';
import { KIND, openRelief } from '../relief';
import type { LookMaker } from '../stage';

const MONO = "'JetBrains Mono Variable', Consolas, monospace";
const YELLOW = '#f4c531';
/** How long the plates take to slide into register, in seconds. */
const SLIDE = 0.7;
/** How many times a second her picture is taken. */
const RATE = 30;
/** How far apart the dots of a screen are, in units of the stage. */
const CELL = { wide: 17, narrow: 40 };
/** The side of her small picture, in dots. */
const PICTURE = { wide: [112, 132], narrow: [56, 66] } as const;

/**
 * The inks she is printed in: one for her shade, dark but not as dark as
 * the page, and a bright one for her light. A pet changes the pair.
 */
const INKS: { shade: string; light: string; es: string; en: string }[] = [
  {
    shade: '#3f3b47',
    light: '#f0596d',
    es: 'grafito + rojo',
    en: 'graphite + red',
  },
  {
    shade: '#283256',
    light: '#8fa6ee',
    es: 'noche + celeste',
    en: 'night + sky',
  },
  { shade: '#4c1d30', light: '#ff7d9c', es: 'vino + rosa', en: 'wine + pink' },
  {
    shade: '#423621',
    light: '#e2bb55',
    es: 'bronce + oro',
    en: 'bronze + gold',
  },
];

const WORDS: Record<Locale, { inks: string }> = {
  es: { inks: 'tintas' },
  en: { inks: 'inks' },
};

const ease = (value: number): number => 1 - (1 - value) ** 3;

/** A number from 0 to 1 that is always the same for a dot of a screen. */
const grain = (across: number, down: number): number => {
  const mixed = Math.sin(across * 127.1 + down * 311.7) * 43758.5453;

  return mixed - Math.floor(mixed);
};

/**
 * Ravenna printed in halftone: screens of round dots, each turned its own
 * way, in two inks and a spot of yellow for her eyes. The ink for her shade
 * is only a little lighter than the page, so she stays a black cat; the
 * bright one prints where the light catches her. The plates slide into
 * register when she arrives; the pointer drags the bright plate off it, and
 * a pet prints her again in the next pair of inks.
 */
const halftone: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { head, tail, eyes, ears } = studio.model;
  const [columns, rows] = stage.narrow ? PICTURE.narrow : PICTURE.wide;
  const relief = openRelief(stage, columns, rows);
  const off = { x: 0, y: 0 };
  const turn = { x: 0, y: 0 };
  let arrivedAt = 0;
  let slide = SLIDE;
  let takenAt = -Infinity;
  let pettedAt = -Infinity;
  let pair = 0;

  /**
   * Reads her picture at a spot of the sheet, between its dots: how much
   * light, how much edge, how much of her there is, and what is nearest.
   */
  const tone = { light: 0, edge: 0, there: 0, amber: 0, kind: KIND.none };
  const readAt = (x: number, y: number) => {
    const { pixels } = relief;
    const across = (x / stage.width) * columns - 0.5;
    // The picture is read from the bottom up.
    const down = (1 - y / stage.height) * rows - 0.5;
    const left = Math.floor(across);
    const low = Math.floor(down);
    const partX = across - left;
    const partY = down - low;
    let best = 0;

    tone.light = 0;
    tone.edge = 0;
    tone.there = 0;
    tone.amber = 0;
    tone.kind = KIND.none;

    for (let corner = 0; corner < 4; corner += 1) {
      const column = left + (corner & 1);
      const row = low + (corner >> 1);
      const weight =
        (corner & 1 ? partX : 1 - partX) * (corner >> 1 ? partY : 1 - partY);

      if (column < 0 || row < 0 || column >= columns || row >= rows) {
        continue;
      }

      const at = (row * columns + column) * 4;
      const kind = pixels[at + 3];

      if (kind) {
        tone.light += (pixels[at] / 255) * weight;
        tone.edge += (pixels[at + 1] / 255) * weight;
        tone.there += weight;
        // On a small stage the slit is thinner than a dot: the eye is whole.
        tone.amber +=
          kind === KIND.eye || (stage.narrow && kind === KIND.slit)
            ? weight
            : 0;
      }

      if (weight > best) {
        best = weight;
        tone.kind = kind;
      }
    }
  };
  /**
   * Prints a plate: a screen of dots turned by `angle`, moved as a whole by
   * (`shiftX`, `shiftY`), each dot as big as `size` says for its spot.
   */
  const print = (
    ink: string,
    cell: number,
    angle: number,
    shiftX: number,
    shiftY: number,
    size: () => number,
  ) => {
    const { width, height } = stage;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = Math.ceil(Math.hypot(width, height) / 2 / cell) + 1;

    pen.fillStyle = ink;
    pen.beginPath();

    for (let down = -reach; down <= reach; down += 1) {
      for (let across = -reach; across <= reach; across += 1) {
        const x = width / 2 + (across * cos - down * sin) * cell;
        const y = height / 2 + (across * sin + down * cos) * cell;

        if (x < 0 || y < 0 || x > width || y > height) {
          continue;
        }

        readAt(x, y);

        if (!tone.there) {
          continue;
        }

        // No two dots take the ink quite the same.
        const radius =
          size() * cell * 0.5 * (0.93 + grain(across, down) * 0.14);

        if (radius > cell * 0.05) {
          pen.moveTo(x + shiftX + radius, y + shiftY);
          pen.arc(x + shiftX, y + shiftY, radius, 0, Math.PI * 2);
        }
      }
    }

    pen.fill();
  };
  /** The mark printers line the plates up with, in the ink of a plate. */
  const mark = (ink: string, x: number, y: number, size: number) => {
    pen.strokeStyle = ink;
    pen.lineWidth = Math.max(1, size * 0.12);
    pen.beginPath();
    pen.arc(x, y, size * 0.55, 0, Math.PI * 2);
    pen.moveTo(x - size, y);
    pen.lineTo(x + size, y);
    pen.moveTo(x, y - size);
    pen.lineTo(x, y + size);
    pen.stroke();
  };

  return {
    arrive: (now) => {
      arrivedAt = now;
      slide = SLIDE;
      off.x = 0;
      off.y = 0;
    },
    draw: (now) => {
      const time = now / 1000;
      const u = stage.unit;
      const { width, height } = stage;
      const cell = (stage.narrow ? CELL.narrow : CELL.wide) * u;
      const since = (now - arrivedAt) / 1000;
      const arrived = ease(Math.max(0, Math.min(1, since / slide)));
      const away = (1 - arrived) * cell * 7;
      const inks = INKS[pair];
      const happy = now - pettedAt < 900;

      stage.begin();
      turn.x += ((pointer.inside ? pointer.x * 0.35 : 0) - turn.x) * 0.08;
      turn.y += ((pointer.inside ? -pointer.y * 0.12 : 0) - turn.y) * 0.08;
      head.rotation.y = Math.sin(time * 0.7) * 0.2 + turn.x;
      head.rotation.x = Math.sin(time * 0.45) * 0.06 + turn.y;
      tail.rotation.z = Math.sin(time * 1.6) * 0.14;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      eyes.forEach((eye) => {
        eye.scale.y = happy || time % 4.3 < 0.14 ? 0.08 : 1;
      });

      if (now - takenAt >= 1000 / RATE - 2) {
        takenAt = now;
        relief.take();
      }

      // The bright plate is never quite in register: it drifts a little on
      // its own, and goes where the pointer drags it.
      const wantX = pointer.inside
        ? pointer.x * cell * 2.4
        : Math.sin(time * 1.3) * cell * 0.42 + cell * 0.2;
      const wantY = pointer.inside
        ? -pointer.y * cell * 2.4
        : Math.sin(time * 0.9 + 1) * cell * 0.3 - cell * 0.15;

      off.x += (wantX - off.x) * 0.14;
      off.y += (wantY - off.y) * 0.14;

      pen.globalAlpha = Math.min(1, since / 0.2);
      // Her shade: everywhere she is, fuller where the light falls.
      print(inks.shade, cell, Math.PI / 12, -away, 0, () =>
        tone.kind === KIND.eye || tone.kind === KIND.slit
          ? 0
          : tone.there * Math.sqrt(0.16 + tone.light * 0.84) * 1.08,
      );
      // Her light: on her edges and where she faces the lamp. The inks mix
      // as light does, on a page this dark.
      pen.globalCompositeOperation = 'screen';
      print(inks.light, cell, (Math.PI * 5) / 12, off.x + away, off.y, () => {
        if (tone.kind === KIND.eye || tone.kind === KIND.slit) {
          return 0;
        }

        const lit =
          tone.kind === KIND.pink
            ? 0.75
            : tone.edge ** 1.7 * 1.5 + Math.max(0, tone.light - 0.8) * 3;

        return tone.there * Math.sqrt(Math.min(1, lit)) * 0.98;
      });
      pen.globalCompositeOperation = 'source-over';
      // The spot of yellow, on a finer screen: her eyes, but for the slit.
      print(
        YELLOW,
        cell * (stage.narrow ? 0.62 : 0.46),
        0,
        0,
        -away * 0.6,
        () => (tone.amber > 0.3 ? Math.min(1, tone.amber * 1.25) * 1.04 : 0),
      );

      if (!stage.narrow) {
        // What a printer leaves at the edge of the sheet: a mark to line
        // the plates up with, and a patch of each ink.
        const size = 13 * u;
        const corners: [number, number][] = [
          [width * 0.06, height * 0.055],
          [width * 0.94, height * 0.945],
        ];
        const patch = 22 * u;
        const foot = height * 0.945;

        corners.forEach(([x, y]) => {
          mark(inks.shade, x - away, y, size);
          pen.globalCompositeOperation = 'screen';
          mark(inks.light, x + off.x + away, y + off.y, size);
          pen.globalCompositeOperation = 'source-over';
        });
        [inks.shade, inks.light, YELLOW].forEach((ink, index) => {
          pen.fillStyle = ink;
          pen.fillRect(
            width * 0.06 - size + index * patch,
            foot - patch / 2,
            patch,
            patch,
          );
        });
        pen.fillStyle = inks.light;
        pen.font = `500 ${Math.round(23 * u)}px ${MONO}`;
        pen.textAlign = 'left';
        pen.textBaseline = 'middle';
        pen.fillText(
          `${WORDS[stage.locale].inks} ${pair + 1}/${INKS.length}: ${inks[stage.locale]}`,
          width * 0.06 - size + patch * 3.5,
          foot + 1 * u,
        );
      }

      pen.globalAlpha = 1;
    },
    pet: (now) => {
      // Printed again, in the next inks: the plates come in once more.
      pettedAt = now;
      pair = (pair + 1) % INKS.length;
      arrivedAt = now;
      slide = 0.5;
    },
    dispose: () => relief.dispose(),
  };
};

export default halftone;
