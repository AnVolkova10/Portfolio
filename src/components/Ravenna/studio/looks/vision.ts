import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  Scene,
  Vector3,
  type Object3D,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';

const MONO = "'JetBrains Mono Variable', Consolas, monospace";
const GREEN = '#62f5a5';
const BLUE = '#6fb8ff';
const PINK = '#ff6f9c';
const NIGHT = '#0d0d0f';
/** How long the detector takes to find her when she arrives, in seconds. */
const LOCK = 0.32;
/** How many times a second the detector looks: fewer than she is drawn. */
const RATE = 24;
const HAPPY_MS = 1500;
/** How long a hand that stopped moving is still seen. */
const HAND_MS = 2600;

const WORDS: Record<
  Locale,
  {
    cat: string;
    happy: string;
    hand: string;
    petting: string;
    searching: string;
    hands: string;
  }
> = {
  es: {
    cat: 'gata',
    happy: 'gata feliz',
    hand: 'mano',
    petting: 'caricia',
    searching: 'buscando…',
    hands: 'manos',
  },
  en: {
    cat: 'cat',
    happy: 'happy cat',
    hand: 'hand',
    petting: 'petting',
    searching: 'searching…',
    hands: 'hands',
  },
};

/** A spot of her, given in the space of the part it is on. */
type Anchor = [home: Object3D, x: number, y: number, z: number];

interface Seen {
  x: number;
  y: number;
  /** Whether it faces the camera: what looks away is not drawn. */
  shown: boolean;
}

const clamp = (value: number, low = -1, high = 1): number =>
  Math.max(low, Math.min(high, value));

/** How far out the skin of her face is at a spot of it, fur included. */
const faceDepth = (x: number, y: number): number | null => {
  const inside = 1 - (x / 0.704) ** 2 - (y / 0.595) ** 2;

  if (inside < 0.16) {
    return null;
  }

  // Her muzzle stands out of the ball of her head.
  const muzzle = 0.675 - (x ** 2 + (y + 0.25) ** 2) * 2.4;

  return Math.max(0.627 * Math.sqrt(inside) + 0.035, muzzle);
};

/**
 * Ravenna as a detector sees her: the cat herself, as a camera would show
 * her, under what the program draws on her. A box follows her, a label says
 * what she is and how sure it is, her joints are marked and joined, and a
 * mesh sits on her face. Nothing is detected: all of it is worked out from
 * her model. The pointer is seen too, as a hand, and a hand on her is a
 * caress; petted, she is a happy cat.
 */
const vision: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears, clock } = model;
  const scene = new Scene();
  const key = new DirectionalLight(0xfff1de, 4.4);
  const rim = new DirectionalLight(0xff4d79, 2.2);
  const cool = new DirectionalLight(0x8fa6ee, 1.9);
  const fill = new PointLight(0xffffff, 3, 12);
  const spot = new Vector3();
  const centre = new Vector3();
  const pose = { headX: 0, headY: 0 };
  const lids = [1, 1];

  // Her joints, as a program that reads poses would name them.
  const joints: Anchor[] = [
    [head, 0, -0.175, 0.69], // 0 nose
    [head, -0.27, 0.04, 0.62], // 1 her right eye
    [head, 0.27, 0.04, 0.62], // 2 her left eye
    [ears[0], -0.04, 0.68, 0.04], // 3 her right ear, the nicked one
    [ears[1], 0.04, 0.68, 0.04], // 4 her left ear
    [cat, 0, -0.02, 0.52], // 5 chest
    [cat, -0.18, -1.24, 0.8], // 6 front paws
    [cat, 0.18, -1.24, 0.8], // 7
    [cat, -0.58, -1.25, 0.46], // 8 hind paws
    [cat, 0.58, -1.25, 0.46], // 9
    [cat, 0.3, -1.02, 0.3], // 10 hip
    [tail, 0.7, -0.02, 0.2], // 11 along her tail
    [tail, 1.08, 0.34, 0.36], // 12
    [tail, 1.1, 0.86, 0.44], // 13
    [tail, 0.66, 1.36, 0.46], // 14 its tip
  ];
  const bones: [number, number][] = [
    [3, 1],
    [4, 2],
    [1, 2],
    [1, 0],
    [2, 0],
    [0, 5],
    [5, 6],
    [5, 7],
    [5, 10],
    [10, 8],
    [10, 9],
    [10, 11],
    [11, 12],
    [12, 13],
    [13, 14],
  ];
  // Her furthest spots: the box goes around these and her joints.
  const edges: Anchor[] = [
    [head, 0, 0.64, 0],
    [head, -0.78, -0.18, 0.1],
    [head, 0.78, -0.18, 0.1],
    [head, -1.2, -0.34, 0.42],
    [head, 1.2, -0.34, 0.42],
    [ears[0], -0.34, 0.3, 0],
    [ears[1], 0.34, 0.3, 0],
    [cat, -0.78, -1.02, 0],
    [cat, 0.78, -1.02, 0],
    [cat, 0, -1.38, 0.7],
    [tail, 1.44, 0.6, 0.3],
    [tail, 1.0, -0.16, 0.2],
    [tail, 0.66, 1.56, 0.36],
  ];

  // The mesh on her face: a net of spots on its skin, in rings around the
  // bridge of her nose, each ring tied to the one inside it.
  const face: Vector3[] = [new Vector3(0, -0.03, faceDepth(0, -0.03) ?? 0.66)];
  const links: [number, number][] = [];
  const rings: number[][] = [[0]];

  [8, 12, 16, 20].forEach((count, ring) => {
    const reach = (ring + 1) / 4;
    const inner = rings[ring];
    const spots: number[] = [];

    for (let step = 0; step < count; step += 1) {
      const turn = ((step + (ring % 2) * 0.5) / count) * Math.PI * 2;
      const x = Math.cos(turn) * 0.63 * reach;
      const y = Math.sin(turn) * 0.5 * reach - 0.03;

      spots.push(face.length);
      face.push(new Vector3(x, y, faceDepth(x, y) ?? 0.3));
    }

    spots.forEach((from, step) => {
      // Around the ring, and in to the two spots nearest on the one inside.
      const across = ((step + 0.5) / count) * inner.length;

      links.push([from, spots[(step + 1) % count]]);
      links.push([from, inner[Math.floor(across) % inner.length]]);

      if (inner.length > 1) {
        links.push([from, inner[Math.ceil(across) % inner.length]]);
      }
    });
    rings.push(spots);
  });

  // The outline of each eye, and her nose and mouth: what a face tracker
  // holds on to.
  const eyeRing = (side: number, lid: number): Vector3[] =>
    Array.from({ length: 10 }, (_, step) => {
      const turn = (step / 10) * Math.PI * 2;
      const x = side * 0.27 + Math.cos(turn) * 0.19;
      const y = 0.04 + Math.sin(turn) * 0.17 * lid;

      return new Vector3(x, y, (faceDepth(x, y) ?? 0.5) + 0.02);
    });
  const mouth: Vector3[] = [
    new Vector3(-0.115, -0.245, 0.64),
    new Vector3(-0.055, -0.3, 0.66),
    new Vector3(0, -0.25, 0.675),
    new Vector3(0.055, -0.3, 0.66),
    new Vector3(0.115, -0.245, 0.64),
  ];

  // What the detector last saw: it looks fewer times than she is drawn.
  const seen = {
    joints: joints.map((): Seen => ({ x: 0, y: 0, shown: true })),
    face: face.map((): Seen => ({ x: 0, y: 0, shown: false })),
    rings: [0, 1].map(() =>
      Array.from({ length: 10 }, (): Seen => ({ x: 0, y: 0, shown: false })),
    ),
    mouth: mouth.map((): Seen => ({ x: 0, y: 0, shown: false })),
    box: { left: 0, top: 0, right: 0, bottom: 0 },
    sure: 0.98,
    handSure: 0.93,
    at: -Infinity,
  };
  let arrivedAt = 0;
  let happyAt = -Infinity;

  key.position.set(2.5, 3, 5);
  rim.position.set(-4, 2.5, -3.5);
  cool.position.set(4, 3, -3);
  fill.position.set(-0.5, -0.4, 3.2);
  scene.add(new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.5), key, rim, cool, fill);

  /** Where a spot of her falls on the sheet. */
  const place = (anchor: Anchor | Vector3, into: Seen, shake: number): void => {
    if (anchor instanceof Vector3) {
      spot.copy(anchor);
      head.localToWorld(spot);
      // A spot of her face is drawn only while it looks at the camera.
      centre.setFromMatrixPosition(head.matrixWorld);
      into.shown =
        spot
          .clone()
          .sub(centre)
          .normalize()
          .dot(centre.copy(stage.camera.position).sub(spot).normalize()) > 0.22;
    } else {
      spot.set(anchor[1], anchor[2], anchor[3]);
      anchor[0].localToWorld(spot);
    }

    spot.project(stage.camera);
    // No detector is steady: every spot trembles a little.
    into.x = (spot.x * 0.5 + 0.5) * stage.width + (Math.random() - 0.5) * shake;
    into.y =
      (0.5 - spot.y * 0.5) * stage.height + (Math.random() - 0.5) * shake;
  };
  const detect = (now: number): void => {
    const shake = 1.6 * stage.unit;
    const edge: Seen = { x: 0, y: 0, shown: true };
    const box = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
    const grow = (at: Seen) => {
      box.left = Math.min(box.left, at.x);
      box.right = Math.max(box.right, at.x);
      box.top = Math.min(box.top, at.y);
      box.bottom = Math.max(box.bottom, at.y);
    };

    joints.forEach((joint, index) => {
      place(joint, seen.joints[index], shake);
      grow(seen.joints[index]);
    });
    edges.forEach((anchor) => {
      place(anchor, edge, shake);
      grow(edge);
    });
    face.forEach((vertex, index) => place(vertex, seen.face[index], 0));
    [-1, 1].forEach((side, eye) => {
      eyeRing(side, Math.max(0.18, lids[eye])).forEach((vertex, index) =>
        place(vertex, seen.rings[eye][index], 0),
      );
    });
    mouth.forEach((vertex, index) => place(vertex, seen.mouth[index], 0));

    const pad = 16 * stage.unit;

    seen.box = {
      left: box.left - pad,
      top: box.top - pad,
      right: box.right + pad,
      bottom: box.bottom + pad,
    };
    seen.sure = 0.96 + Math.random() * 0.03;
    // A hand that moves fast is harder to be sure of.
    seen.handSure = clamp(
      0.95 - Math.hypot(pointer.moveX, pointer.moveY) * 0.004,
      0.61,
      0.95,
    );
    seen.handSure -= Math.random() * 0.02;
    seen.at = now;
  };
  /** A box as detectors draw it: faint all around, bold at its corners. */
  const frame = (
    left: number,
    top: number,
    right: number,
    bottom: number,
    colour: string,
    alpha: number,
    bold = 1,
  ): void => {
    const u = stage.unit;
    const corner = Math.min(right - left, bottom - top) * 0.16;

    pen.strokeStyle = colour;
    pen.globalAlpha = alpha * 0.35;
    pen.lineWidth = Math.max(1, 1.5 * u);
    pen.strokeRect(left, top, right - left, bottom - top);
    pen.globalAlpha = alpha;
    pen.lineWidth = Math.max(2, (stage.narrow ? 9 : 4.5) * u * bold);
    pen.beginPath();
    [
      [left, top, 1, 1],
      [right, top, -1, 1],
      [left, bottom, 1, -1],
      [right, bottom, -1, -1],
    ].forEach(([x, y, across, down]) => {
      pen.moveTo(x + corner * across, y);
      pen.lineTo(x, y);
      pen.lineTo(x, y + corner * down);
    });
    pen.stroke();
    pen.globalAlpha = 1;
  };
  /** The tab on a box that says what is in it. */
  const tab = (
    text: string,
    left: number,
    top: number,
    colour: string,
    alpha: number,
  ): void => {
    const u = stage.unit;
    const size = Math.round((stage.narrow ? 74 : 27) * u);
    const high = size * 1.5;

    pen.font = `600 ${size}px ${MONO}`;

    const wide = pen.measureText(text).width + size * 0.9;
    const x = clamp(left, 0, stage.width - wide);
    // Above the box when there is room, inside it when there is not.
    const y = top - high < 0 ? top : top - high;

    pen.globalAlpha = alpha;
    pen.fillStyle = colour;
    pen.fillRect(x, y, wide, high);
    pen.fillStyle = NIGHT;
    pen.textAlign = 'left';
    pen.textBaseline = 'middle';
    pen.fillText(text, x + size * 0.4, y + high / 2 + size * 0.05);
    pen.globalAlpha = 1;
  };
  const heart = (x: number, y: number, size: number, alpha: number): void => {
    pen.globalAlpha = alpha;
    pen.fillStyle = PINK;
    pen.beginPath();
    pen.moveTo(x, y + size * 0.9);
    pen.bezierCurveTo(
      x - size * 1.5,
      y - size * 0.1,
      x - size * 0.6,
      y - size * 1.1,
      x,
      y - size * 0.3,
    );
    pen.bezierCurveTo(
      x + size * 0.6,
      y - size * 1.1,
      x + size * 1.5,
      y - size * 0.1,
      x,
      y + size * 0.9,
    );
    pen.fill();
    pen.globalAlpha = 1;
  };

  return {
    ready: () => studio.furry(),
    arrive: (now) => {
      arrivedAt = now;
      seen.at = -Infinity;
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const u = stage.unit;
      const words = WORDS[stage.locale];
      const happy = now - happyAt < HAPPY_MS;
      const handAge = now - pointer.movedAt;
      const hand = pointer.inside && handAge < HAND_MS;
      // With nobody to follow, she looks around on her own.
      const wantX = hand ? clamp(pointer.x * 0.9) : Math.sin(time * 0.6) * 0.45;
      const wantY = hand
        ? clamp(-pointer.y * 0.7 - 0.2)
        : Math.sin(time * 0.43) * 0.2;
      const blink = happy || time % 4.2 < 0.13 ? 0.06 : 1;

      stage.begin();
      studio.wear(null, true);
      scene.add(cat);
      pose.headY += (wantX * 0.5 - pose.headY) * 0.09;
      pose.headX += (wantY * 0.3 - pose.headX) * 0.09;
      head.rotation.set(pose.headX, pose.headY, -pose.headY * 0.18);
      cat.rotation.y = -0.14 + pose.headY * 0.22;
      eyes.forEach((eye, index) => {
        const rest = (index === 0 ? -1 : 1) * 0.26;

        lids[index] += (blink - lids[index]) * 0.45;
        eye.rotation.set(wantY * 0.2, rest + wantX * 0.28, 0);
        eye.scale.y = lids[index];
      });
      tail.rotation.z = Math.sin(time * 1.7) * 0.12;
      tail.rotation.x = Math.sin(time * 1.1) * 0.08;
      cat.scale.y = 1 + Math.sin(time * 1.4) * 0.008;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      clock.value = time;
      cat.updateMatrixWorld(true);

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.render(scene, stage.camera);
      stage.show();

      if (now - seen.at >= 1000 / RATE) {
        detect(now);
      }

      const { box } = seen;
      const colour = happy ? PINK : GREEN;
      const overHer =
        hand &&
        pointer.left > box.left &&
        pointer.left < box.right &&
        pointer.top > box.top &&
        pointer.top < box.bottom;

      if (since < LOCK) {
        // Still looking for her: the box closes in from the whole picture.
        const closing = 1 - (1 - since / LOCK) ** 3;
        const from = (edge: number, end: number) =>
          end + (edge - end) * closing;

        pen.setLineDash([14 * u, 10 * u]);
        frame(
          from(box.left, stage.width * 0.03),
          from(box.top, stage.height * 0.04),
          from(box.right, stage.width * 0.97),
          from(box.bottom, stage.height * 0.97),
          '#f4f1ec',
          0.8,
        );
        pen.setLineDash([]);

        if (!stage.narrow) {
          tab(
            words.searching,
            stage.width * 0.05,
            stage.height * 0.09,
            '#f4f1ec',
            0.9,
          );
        }

        return;
      }

      const found = since - LOCK;
      // The moment she is found the box flashes, bolder.
      const flash = Math.max(0, 1 - found / 0.18);

      // The mesh on her face: too fine for a small stage.
      if (!stage.narrow) {
        const meshed = clamp((found - 0.12) / 0.3, 0, 1);

        pen.strokeStyle = happy ? PINK : '#bfffe0';
        pen.lineWidth = Math.max(1, 1.1 * u);
        pen.globalAlpha = 0.3 * meshed;
        pen.beginPath();
        links.forEach(([from, to]) => {
          const [one, two] = [seen.face[from], seen.face[to]];

          if (one.shown && two.shown) {
            pen.moveTo(one.x, one.y);
            pen.lineTo(two.x, two.y);
          }
        });
        pen.stroke();
        pen.fillStyle = happy ? PINK : '#eafff4';
        pen.globalAlpha = 0.75 * meshed;
        seen.face.forEach((vertex) => {
          if (vertex.shown) {
            pen.fillRect(
              vertex.x - 1.3 * u,
              vertex.y - 1.3 * u,
              2.6 * u,
              2.6 * u,
            );
          }
        });
        pen.globalAlpha = 0.95 * meshed;
        pen.lineWidth = Math.max(1, 2 * u);
        pen.strokeStyle = happy ? PINK : '#eafff4';
        [...seen.rings, seen.mouth].forEach((line, index) => {
          if (line.some((vertex) => !vertex.shown)) {
            return;
          }

          pen.beginPath();
          line.forEach((vertex) => pen.lineTo(vertex.x, vertex.y));

          if (index < 2) {
            pen.closePath();
          }

          pen.stroke();
        });
        pen.globalAlpha = 1;
      }

      // Her joints come up one after the other, and the lines between them.
      const jointsUp = clamp(found / 0.36, 0, 1) * joints.length;

      pen.strokeStyle = colour;
      pen.lineWidth = Math.max(1, (stage.narrow ? 5 : 2.4) * u);
      pen.globalAlpha = 0.7;
      pen.beginPath();
      bones.forEach(([from, to]) => {
        if (Math.max(from, to) < jointsUp) {
          pen.moveTo(seen.joints[from].x, seen.joints[from].y);
          pen.lineTo(seen.joints[to].x, seen.joints[to].y);
        }
      });
      pen.stroke();
      pen.globalAlpha = 1;
      seen.joints.forEach((joint, index) => {
        if (index >= jointsUp) {
          return;
        }

        const size = (stage.narrow ? 15 : 5.5) * u;

        pen.fillStyle = NIGHT;
        pen.beginPath();
        pen.arc(joint.x, joint.y, size, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = index < 5 ? '#f4f1ec' : colour;
        pen.beginPath();
        pen.arc(joint.x, joint.y, size * 0.62, 0, Math.PI * 2);
        pen.fill();
      });

      frame(box.left, box.top, box.right, box.bottom, colour, 1, 1 + flash);
      tab(
        happy ? `${words.happy} 1.00` : `${words.cat} ${seen.sure.toFixed(2)}`,
        box.left,
        box.top,
        colour,
        1,
      );

      if (!stage.narrow) {
        // What else the detector has in the picture.
        pen.font = `500 ${Math.round(25 * u)}px ${MONO}`;
        pen.fillStyle = colour;
        pen.globalAlpha = 0.85 * clamp(found / 0.4, 0, 1);
        pen.textAlign = 'right';
        pen.textBaseline = 'top';
        pen.fillText(
          `${joints.length} pts · ${words.hands} ${hand ? 1 : 0}`,
          box.right,
          Math.min(box.bottom + 10 * u, stage.height - 30 * u),
        );
        pen.globalAlpha = 1;
      }

      // The pointer is seen too: a hand, and on her, a caress.
      if (hand) {
        const fade = clamp((HAND_MS - handAge) / 500, 0, 1);
        const half = (stage.narrow ? 110 : 62) * u;
        const handColour = overHer ? PINK : BLUE;

        frame(
          pointer.left - half,
          pointer.top - half,
          pointer.left + half,
          pointer.top + half,
          handColour,
          fade,
          0.8,
        );

        if (!stage.narrow) {
          tab(
            `${overHer ? words.petting : words.hand} ${seen.handSure.toFixed(2)}`,
            pointer.left - half,
            pointer.top - half,
            handColour,
            fade,
          );
        }
      }

      // Petted: hearts go up from her head.
      if (happy) {
        const gone = (now - happyAt) / HAPPY_MS;
        const top = Math.min(seen.joints[3].y, seen.joints[4].y);
        const middle = (seen.joints[3].x + seen.joints[4].x) / 2;

        [-1, 0, 1].forEach((side, index) => {
          const late = clamp(gone * 1.4 - index * 0.16, 0, 1);

          heart(
            middle + side * 95 * u + Math.sin(late * 5 + index) * 12 * u,
            top + (70 - late * 130) * u,
            (stage.narrow ? 34 : 21) * u * (0.6 + late * 0.5),
            Math.sin(late * Math.PI),
          );
        });
      }
    },
    pet: (now) => {
      happyAt = now;
    },
    dispose: () => {
      scene.remove(cat);
      [key, rim, cool, fill].forEach((light) => light.dispose());
    },
  };
};

export default vision;
