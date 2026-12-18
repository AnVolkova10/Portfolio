import { PURR_SECONDS, readPurr } from '../../purr';
import { KIND, openRelief } from '../relief';
import type { LookMaker } from '../stage';

const PALE = [244, 241, 236];
const AMBER = '#f4c531';
const PINK = '#e8718c';
const RED = [240, 89, 109];
/** How many lines she is drawn with, and how many spots along each. */
const SIZES = { wide: [44, 132], narrow: [22, 72] } as const;
/** How many rows of her picture are read for each line. */
const FINE = 3;
/** How long the lines take to rise into her when she arrives, in seconds. */
const RISE = 0.75;
/** How many times a second her picture is taken. */
const RATE = 30;
/** How long a plucked line rings, in seconds, and how fast it swings. */
const RING = 0.8;
const PITCH = 6.5;
/** The loudest her purr gets as it is read: what fills a line. */
const LOUD = 0.2;

/** A line that was plucked. */
interface Plucked {
  /** How far it was pulled, in line spacings; nothing, and it is still. */
  pull: number;
  /** Where along it, from 0 to 1. */
  where: number;
  at: number;
}

const ease = (value: number): number => 1 - (1 - value) ** 3;

/**
 * How full her purr is at a moment of its 1.9 seconds: a breath in, a
 * turn, and a breath out. The same shape her sound has.
 */
const breathAt = (seconds: number): number => {
  const half = PURR_SECONDS / 2;
  const stops: [number, number][] = [
    [0, 0],
    [0.16, 1.15],
    [half - 0.12, 1],
    [half, 0.3],
    [half + 0.16, 1.3],
    [PURR_SECONDS, 0],
  ];

  for (let index = 1; index < stops.length; index += 1) {
    const [from, low] = stops[index - 1];
    const [to, high] = stops[index];

    if (seconds <= to) {
      return low + ((high - low) * (seconds - from)) / (to - from);
    }
  }

  return 0;
};

/**
 * Ravenna as sound on a screen: lines across the page that rise where she
 * is, the nearer ones hiding those behind, her eyes in amber on the lines
 * that cross them. They come in flat and rise into her. The pointer plucks
 * the lines it crosses, and each rings like a string; petted, the sound of
 * her purr itself runs along them.
 */
const waves: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { head, tail, eyes, ears } = studio.model;
  const [lines, spots] = stage.narrow ? SIZES.narrow : SIZES.wide;
  const relief = openRelief(stage, spots, lines * FINE);
  /** How high each spot of each line stands, from 0 to 1, and its goal. */
  const high = new Float32Array(lines * spots);
  const goal = new Float32Array(lines * spots);
  const raw = new Float32Array(spots);
  /** What each spot is of: a kind of the relief. */
  const kinds = new Uint8Array(lines * spots);
  const strings: Plucked[] = Array.from({ length: lines }, () => ({
    pull: 0,
    where: 0.5,
    at: 0,
  }));
  const ys = new Float32Array(spots);
  const sound = new Float32Array(new ArrayBuffer(4096 * 4));
  /** A purr made here, for where the sound cannot be read: slow noise. */
  const drawn = new Float32Array(4096);
  const turn = { x: 0, y: 0 };
  let arrivedAt = 0;
  let takenAt = -Infinity;
  let pettedAt = -Infinity;
  let pluckedAt = 0;
  let loudest = LOUD;
  let before = Number.NaN;

  for (let index = 0, last = 0; index < drawn.length; index += 1) {
    last = (last + 0.11 * (Math.random() * 2 - 1)) / 1.02;
    drawn[index] = last;
  }

  /** Reads her picture into where every spot of every line should stand. */
  const read = () => {
    const { pixels } = relief;

    for (let line = 0; line < lines; line += 1) {
      for (let spot = 0; spot < spots; spot += 1) {
        let sum = 0;
        let seen = 0;
        let amber = 0;
        let kind = KIND.none;

        for (let fine = 0; fine < FINE; fine += 1) {
          // The picture is read from the bottom up.
          const row = (lines - 1 - line) * FINE + fine;
          const at = (row * spots + spot) * 4;
          const what = pixels[at + 3];

          if (what) {
            seen += 1;
            sum +=
              0.2 + (pixels[at + 2] / 255) * 0.58 + (pixels[at] / 255) * 0.22;
            amber += what === KIND.eye ? 1 : 0;
            kind = kind === KIND.slit ? kind : what;
          }
        }

        raw[spot] = sum / FINE;
        // An eye shows on the lines that cross it, not on one that only
        // grazes it: shut, it leaves no mark.
        kinds[line * spots + spot] = !seen
          ? KIND.none
          : amber >= 2
            ? KIND.eye
            : kind === KIND.eye
              ? KIND.fur
              : kind;
      }

      // Each spot leans on its neighbours: the line flows.
      for (let spot = 0; spot < spots; spot += 1) {
        const at = (shift: number) =>
          raw[Math.max(0, Math.min(spots - 1, spot + shift))];

        goal[line * spots + spot] =
          (at(-2) + at(-1) * 2 + at(0) * 3 + at(1) * 2 + at(2)) / 9;
      }
    }
  };
  const pluck = (line: number, where: number, pull: number, at: number) => {
    const string = strings[line];

    if (string) {
      string.pull = pull;
      string.where = Math.max(0.08, Math.min(0.92, where));
      string.at = at;
    }
  };
  /** How far a plucked line is from its place at a spot, in spacings. */
  const swing = (string: Plucked, along: number, now: number): number => {
    const since = (now - string.at) / 1000;

    if (!string.pull || since < 0) {
      return 0;
    }

    if (since > RING * 5) {
      string.pull = 0;

      return 0;
    }

    let far = 0;

    // A plucked string: its tone and the three over it, each dying sooner.
    for (let tone = 1; tone <= 4; tone += 1) {
      far +=
        (Math.sin(tone * Math.PI * string.where) / (tone * tone)) *
        Math.sin(tone * Math.PI * along) *
        Math.cos(tone * Math.PI * 2 * PITCH * since) *
        Math.exp((-since * (0.6 + tone * 0.4)) / RING);
    }

    return far * string.pull;
  };

  /** How much a plucked line still rings, from 1 down to nothing. */
  const ringing = (string: Plucked, now: number): number => {
    const since = (now - string.at) / 1000;

    return string.pull && since >= 0 ? Math.exp((-since * 1.6) / RING) : 0;
  };

  return {
    arrive: (now) => {
      arrivedAt = now;
      pluckedAt = now;
      before = Number.NaN;
      high.fill(0);
      strings.forEach((string) => {
        string.pull = 0;
      });
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const u = stage.unit;
      const { width, height } = stage;
      const gap = height / (lines + 2);
      // How far up a line goes where she is nearest.
      const reach = gap * (stage.narrow ? 2.6 : 3.4);
      const purring = (now - pettedAt) / 1000;
      const isPurring = purring >= 0 && purring < PURR_SECONDS;

      stage.begin();
      // She looks around, and at the pointer when it is on her.
      turn.x += ((pointer.inside ? pointer.x * 0.4 : 0) - turn.x) * 0.08;
      turn.y += ((pointer.inside ? -pointer.y * 0.14 : 0) - turn.y) * 0.08;
      head.rotation.y = Math.sin(time * 0.7) * 0.22 + turn.x;
      head.rotation.x = Math.sin(time * 0.45) * 0.06 + turn.y;
      tail.rotation.z = Math.sin(time * 1.6) * 0.14;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      eyes.forEach((eye) => {
        // Petted, she shuts them a moment; and she blinks.
        eye.scale.y =
          (purring >= 0 && purring < 0.9) || time % 4.3 < 0.14 ? 0.08 : 1;
      });

      if (now - takenAt >= 1000 / RATE - 2) {
        takenAt = now;
        relief.take();
        read();
      }

      for (let index = 0; index < high.length; index += 1) {
        high[index] += (goal[index] - high[index]) * 0.3;
      }

      /** Where a line is at a spot of it, down the sheet. */
      const base = (line: number) => (line + 1.5) * gap + reach * 0.42;
      const rise = (line: number) =>
        // The lines rise one after the other, from her feet up.
        ease(
          Math.max(
            0,
            Math.min(1, (since - (1 - line / lines) * 0.22) / (RISE - 0.22)),
          ),
        );

      // The pointer plucks the lines it goes across.
      if (pointer.seen && pointer.inside) {
        const along = pointer.left / width;
        const spot = Math.max(
          0,
          Math.min(spots - 1, Math.round(along * spots)),
        );

        if (!Number.isNaN(before) && before !== pointer.top) {
          const low = Math.min(before, pointer.top);
          const top = Math.max(before, pointer.top);
          const pull = Math.max(0.5, Math.min(1.5, (top - low) / gap / 2));
          let crossed = 0;

          for (let line = 0; line < lines; line += 1) {
            const y = base(line) - high[line * spots + spot] * reach;

            if (y > low && y <= top) {
              // One after the other, as a hand goes down a harp.
              pluck(
                line,
                along,
                pointer.top > before ? pull : -pull,
                now + crossed * 14,
              );
              crossed += 1;
            }
          }

          if (crossed) {
            pluckedAt = now;
          }
        }

        before = pointer.top;
      } else {
        before = Number.NaN;
      }

      // With nobody to pluck them, one of her lines rings now and then.
      if (since > RISE + 0.15 && now - pluckedAt > 1150 && !isPurring) {
        const line = Math.floor(lines * (0.3 + Math.random() * 0.5));

        pluckedAt = now;
        pluck(line, 0.3 + Math.random() * 0.4, 1.1, now);
      }

      // Her purr: the sound itself where it can be read, or one drawn here.
      let heard = false;
      let voice = 0;

      if (isPurring) {
        heard = readPurr(sound);

        if (heard) {
          let peak = 0;

          for (let index = 0; index < sound.length; index += 16) {
            peak = Math.max(peak, Math.abs(sound[index]));
          }

          // Silence where a sound should be: it is not playing after all.
          heard = peak > 0.0015 || purring < 0.12;
          loudest = Math.max(loudest * 0.995, peak, LOUD * 0.4);
        }

        voice = heard ? 1 / loudest : breathAt(purring) / 0.18;
      }

      const beat = isPurring && !heard ? 0.5 + 0.5 * ((purring * 25) % 1) : 1;
      const shift = Math.floor(time * 9000);
      /** How far the purr moves a spot of a line, from -1 to 1. */
      const purrAt = (line: number, spot: number): number => {
        const at = spot * 9 + line * 131;

        return Math.max(
          -1.2,
          Math.min(
            1.2,
            heard
              ? sound[at % sound.length] * voice
              : drawn[(at * 3 + shift) % drawn.length] * voice * beat,
          ),
        );
      };
      const edge = pen.createLinearGradient(0, 0, width, 0);
      const thin = Math.max(1, (stage.narrow ? 6 : 2.3) * u);
      const glow = isPurring ? breathAt(purring) / 1.3 : 0;

      // Where she is, the line is bright; red comes into it as she purrs.
      const bright = `rgb(${PALE.map((part, index) =>
        Math.round(part + (RED[index] - part) * Math.min(1, glow)),
      ).join(', ')})`;

      edge.addColorStop(0.02, `rgba(${PALE.join(', ')}, 0)`);
      edge.addColorStop(0.2, `rgba(${PALE.join(', ')}, 0.3)`);
      edge.addColorStop(0.8, `rgba(${PALE.join(', ')}, 0.3)`);
      edge.addColorStop(0.98, `rgba(${PALE.join(', ')}, 0)`);
      pen.lineJoin = 'round';
      pen.lineCap = 'round';

      /** Draws a line from a spot to another, through the spots between. */
      const trace = (from: number, to: number) => {
        const x = (spot: number) => ((spot + 0.5) / spots) * width;

        pen.beginPath();
        pen.moveTo(x(from), ys[from]);

        for (let spot = from + 1; spot < to; spot += 1) {
          pen.quadraticCurveTo(
            x(spot),
            ys[spot],
            (x(spot) + x(spot + 1)) / 2,
            (ys[spot] + ys[spot + 1]) / 2,
          );
        }

        pen.lineTo(x(to), ys[to]);
      };
      /** Strokes every run of a line whose spots pass a test. */
      const runs = (
        line: number,
        test: (kind: number) => boolean,
        style: string,
        wide: number,
      ) => {
        let from = -1;

        for (let spot = 0; spot <= spots; spot += 1) {
          const passes = spot < spots && test(kinds[line * spots + spot]);

          if (passes && from < 0) {
            from = spot;
          } else if (!passes && from >= 0) {
            trace(Math.max(0, from - 1), Math.min(spots - 1, spot));
            pen.strokeStyle = style;
            pen.lineWidth = wide;
            pen.stroke();
            from = -1;
          }
        }
      };

      // From the line furthest back to the nearest: each hides what is
      // behind the rise of it.
      for (let line = 0; line < lines; line += 1) {
        const floor = base(line);
        const up = rise(line);
        const string = strings[line];

        for (let spot = 0; spot < spots; spot += 1) {
          const stands = high[line * spots + spot];
          // Her purr runs along her, and barely past her.
          const purr = voice
            ? purrAt(line, spot) * (0.12 + Math.min(1, stands * 4) * 0.88)
            : 0;

          ys[spot] =
            floor -
            stands * reach * up -
            swing(string, spot / (spots - 1), now) * gap * 1.15 -
            purr * gap * 0.62;
        }

        trace(0, spots - 1);
        pen.lineTo(width, floor + thin);
        pen.lineTo(0, floor + thin);
        pen.closePath();
        pen.globalCompositeOperation = 'destination-out';
        pen.fillStyle = '#000';
        pen.fill();
        pen.globalCompositeOperation = 'source-over';
        trace(0, spots - 1);
        pen.strokeStyle = edge;
        pen.lineWidth = thin;
        // A line that rings is lit all along while it does.
        pen.globalAlpha = Math.min(
          3.3,
          (0.35 + up * 0.65) * (1 + ringing(string, now) * 2.3),
        );
        pen.stroke();
        pen.globalAlpha = up;
        runs(line, (kind) => kind !== KIND.none, bright, thin * 1.25);
        runs(line, (kind) => kind === KIND.pink, PINK, thin * 1.4);
        runs(line, (kind) => kind === KIND.eye, AMBER, thin * 2.3);
        pen.globalAlpha = 1;
      }
    },
    pet: (now) => {
      pettedAt = now;
      loudest = LOUD;
    },
    dispose: () => relief.dispose(),
  };
};

export default waves;
