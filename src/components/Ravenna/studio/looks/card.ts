import {
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';

const RED = '#d7374d';
const RED_LIGHT = '#f0596d';
const AMBER = '#f4c531';
const GOLD = '#e2bb55';
const PAPER = '#f4f1ec';
const QUIET = '#a3a8b1';
const SOFT = '#cfcac2';
const SANS = "'Plus Jakarta Sans Variable', system-ui, sans-serif";
const MONO = "'JetBrains Mono Variable', Consolas, monospace";
const SERIF = "'Newsreader Variable', Georgia, serif";
/** The card, in the units of the scene: five wide for every seven high. */
const CARD = { wide: 2.5, high: 3.5 };
/** How long the card takes to turn over when she arrives, in seconds. */
const FLIP = 0.7;
/** How long the die tumbles before it lands, and how long it stays. */
const TUMBLE = 0.62;
const STAYS = 2.3;

/** How a roll for a pet went. */
type Outcome = 'fumble' | 'near' | 'hit' | 'crit';

const WORDS: Record<
  Locale,
  {
    kind: string;
    stats: [string, number][];
    gifts: [string, string][];
    ask: string;
    pet: string;
    outcomes: Record<Outcome, string>;
  }
> = {
  es: {
    kind: 'GATA NEGRA · FAMILIAR DE NIVEL 7',
    stats: [
      ['SIGILO', 18],
      ['CARISMA', 20],
      ['AGILIDAD', 17],
      ['SIESTA', 19],
      ['PACIENCIA', 3],
      ['APETITO', 16],
    ],
    gifts: [
      ['Vista nocturna.', 'Ve donde vos no.'],
      ['Ronroneo.', 'Cura 1d4 de ánimo.'],
    ],
    ask: 'Acariciala: tirás 1d20',
    pet: 'Caricia',
    outcomes: {
      fumble: 'pifia, te ignora',
      near: 'pasa raspando',
      hit: 'éxito',
      crit: '¡crítico!',
    },
  },
  en: {
    kind: 'BLACK CAT · LEVEL 7 FAMILIAR',
    stats: [
      ['STEALTH', 18],
      ['CHARM', 20],
      ['AGILITY', 17],
      ['NAPPING', 19],
      ['PATIENCE', 3],
      ['APPETITE', 16],
    ],
    gifts: [
      ['Night sight.', 'Sees where you cannot.'],
      ['Purr.', 'Heals 1d4 of mood.'],
    ],
    ask: 'Pet her: you roll 1d20',
    pet: 'Pet',
    outcomes: {
      fumble: 'fumble, she ignores you',
      near: 'just barely',
      hit: 'success',
      crit: 'critical!',
    },
  },
};

/** The face of the card: its size and the window of her portrait, in dots. */
const WIDE = {
  size: [1000, 1400],
  window: [72, 250, 928, 810],
} as const;
const NARROW = {
  size: [500, 700],
  window: [38, 138, 462, 560],
} as const;

const CARD_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
/**
 * The card: its face with her portrait set in the window, or its back; a
 * band of light that crosses it as it tilts, and a foil that turns to
 * colours wherever the print is in the inks of the frame.
 */
const CARD_FRAGMENT = /* glsl */ `
  uniform sampler2D tFace;
  uniform sampler2D tBack;
  uniform sampler2D tPortrait;
  uniform vec4 uWindow;
  uniform vec2 uTilt;
  uniform float uFoil;
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 at) {
    return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // The curve films give light, so her fur keeps its sheen.
  vec3 filmic(vec3 light) {
    light *= 1.05;

    return clamp(
      (light * (2.51 * light + 0.03)) / (light * (2.43 * light + 0.59) + 0.14),
      0.0,
      1.0
    );
  }

  void main() {
    vec2 uv = vUv;

    if (!gl_FrontFacing) {
      uv.x = 1.0 - uv.x;
    }

    // Round corners.
    vec2 size = vec2(${CARD.wide.toFixed(1)}, ${CARD.high.toFixed(1)});
    vec2 inCard = abs(vUv - 0.5) * size - (size * 0.5 - 0.13);
    float edge = length(max(inCard, 0.0)) - 0.13;
    float alpha = 1.0 - smoothstep(-fwidth(edge), fwidth(edge), edge);
    vec3 ink = gl_FrontFacing
      ? texture2D(tFace, uv).rgb
      : texture2D(tBack, uv).rgb;
    float most = max(ink.r, max(ink.g, ink.b));
    float least = min(ink.r, min(ink.g, ink.b));
    // Where the print is in colour, it is foil.
    float foil = smoothstep(0.1, 0.5, most - least);
    vec3 picture = ink;

    if (gl_FrontFacing) {
      vec2 inWindow = (uv - uWindow.xy) / (uWindow.zw - uWindow.xy);

      if (
        inWindow.x > 0.0 && inWindow.x < 1.0 &&
        inWindow.y > 0.0 && inWindow.y < 1.0
      ) {
        vec4 cat = texture2D(tPortrait, inWindow);

        picture = picture * (1.0 - cat.a) + filmic(cat.rgb);
        foil *= 1.0 - cat.a;
      }
    }

    // The band of light, and where on the card the tilt puts it.
    float along = uv.x + uv.y * 0.55;
    float at = 0.78 + uTilt.x * 1.9 - uTilt.y * 1.3;
    float band = exp(-pow((along - at) / 0.13, 2.0));
    float hue = along * 1.4 + uTilt.x * 2.2 + uTilt.y * 1.4;
    vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));
    // Specks of the foil, each catching the light at its own tilt.
    vec2 grid = uv * vec2(130.0, 182.0);
    vec2 cell = floor(grid);
    float glint = 0.5 + 0.5 * sin(
      hash(cell + 7.0) * 40.0 + uTilt.x * 26.0 + uTilt.y * 19.0 + uTime * 1.5
    );
    float speck =
      step(0.9, hash(cell)) *
      pow(glint, 12.0) *
      smoothstep(0.5, 0.15, length(fract(grid) - 0.5));

    picture += band * 0.055;
    picture += rainbow * foil * (0.16 + band * 0.5 + uFoil * 0.5);
    picture += rainbow * speck * (foil * 0.9 + uFoil * 0.7);

    gl_FragColor = vec4(picture, 1.0);
    #include <colorspace_fragment>
    gl_FragColor *= alpha;
  }
`;

const clamp = (value: number, low = 0, high = 1): number =>
  Math.max(low, Math.min(high, value));
const smooth = (from: number, to: number, value: number): number => {
  const share = clamp((value - from) / (to - from));

  return share * share * (3 - 2 * share);
};
const outcomeOf = (roll: number): Outcome => {
  if (roll === 1) {
    return 'fumble';
  }

  if (roll === 20) {
    return 'crit';
  }

  return roll < 8 ? 'near' : 'hit';
};

/** A shape with six sides, as a twenty-sided die looks from the front. */
const hexagon = (
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  reach: number,
): void => {
  pen.beginPath();

  for (let corner = 0; corner < 6; corner += 1) {
    const turn = (corner / 6) * Math.PI * 2 - Math.PI / 2;

    pen.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
  }

  pen.closePath();
};

const rounded = (
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  wide: number,
  high: number,
  corner: number,
): void => {
  pen.beginPath();
  pen.moveTo(x + corner, y);
  pen.arcTo(x + wide, y, x + wide, y + high, corner);
  pen.arcTo(x + wide, y + high, x, y + high, corner);
  pen.arcTo(x, y + high, x, y, corner);
  pen.arcTo(x, y, x + wide, y, corner);
  pen.closePath();
};

/** What the card says at its foot: the invitation, or how the roll went. */
interface Said {
  locale: Locale;
  roll: number | null;
}

/** Prints the face of the card. Her portrait goes in the window, after. */
const printFace = (
  pen: CanvasRenderingContext2D,
  narrow: boolean,
  { locale, roll }: Said,
): void => {
  const words = WORDS[locale];
  const [wide, high] = narrow ? NARROW.size : WIDE.size;
  const [left, top, right, bottom] = narrow ? NARROW.window : WIDE.window;
  // Sizes are given for the wide card: the narrow one is half as big.
  const u = wide / 1000;
  const paper = pen.createLinearGradient(0, 0, 0, high);
  const outcome = roll === null ? null : outcomeOf(roll);
  const tone =
    outcome === 'crit' ? AMBER : outcome === 'fumble' ? RED_LIGHT : PAPER;

  paper.addColorStop(0, '#1b1b1f');
  paper.addColorStop(1, '#111114');
  pen.fillStyle = paper;
  pen.fillRect(0, 0, wide, high);

  // The frame: a heavy line and a fine one.
  pen.strokeStyle = RED;
  pen.lineWidth = 7 * u;
  rounded(pen, 26 * u, 26 * u, wide - 52 * u, high - 52 * u, 40 * u);
  pen.stroke();
  pen.globalAlpha = 0.55;
  pen.lineWidth = 2 * u;
  rounded(pen, 44 * u, 44 * u, wide - 88 * u, high - 88 * u, 26 * u);
  pen.stroke();
  pen.globalAlpha = 1;

  // Her name.
  pen.fillStyle = PAPER;
  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'left';
  pen.font = `italic 600 ${Math.round((narrow ? 150 : 104) * u)}px ${SERIF}`;
  pen.fillText('Ravenna', (narrow ? 84 : 80) * u, (narrow ? 222 : 168) * u);

  // The window of the portrait: the dark she sits in, with a glow.
  const middle = (left + right) / 2;
  const heart = top + (bottom - top) * 0.42;
  const glow = pen.createRadialGradient(
    middle,
    heart,
    0,
    middle,
    heart,
    (right - left) * 0.62,
  );

  glow.addColorStop(0, '#531624');
  glow.addColorStop(0.55, '#2a0d15');
  glow.addColorStop(1, '#120a0d');
  rounded(pen, left, top, right - left, bottom - top, 20 * u);
  pen.fillStyle = glow;
  pen.fill();
  pen.save();
  pen.clip();
  // Rays behind her, as cards give their heroes.
  pen.translate(middle, heart);
  pen.fillStyle = 'rgba(240, 89, 109, 0.09)';

  for (let beam = 0; beam < 14; beam += 1) {
    pen.rotate((Math.PI * 2) / 14);
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(-52 * u, -wide);
    pen.lineTo(52 * u, -wide);
    pen.fill();
  }

  pen.restore();
  pen.strokeStyle = GOLD;
  pen.lineWidth = 4 * u;
  rounded(pen, left, top, right - left, bottom - top, 20 * u);
  pen.stroke();

  if (narrow) {
    // No room for more: the roll, or the die that asks for one.
    pen.font = `800 ${Math.round(190 * u)}px ${MONO}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = roll === null ? GOLD : tone;
    pen.fillText(roll === null ? 'd20' : `${roll}`, wide / 2, 1262 * u);

    return;
  }

  // Her level, in a die seen from the front.
  pen.strokeStyle = GOLD;
  pen.lineWidth = 4 * u;
  hexagon(pen, 862 * u, 132 * u, 56 * u);
  pen.stroke();
  pen.fillStyle = AMBER;
  pen.font = `800 ${Math.round(58 * u)}px ${MONO}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('7', 862 * u, 136 * u);

  // What she is.
  pen.fillStyle = RED_LIGHT;
  pen.font = `600 ${Math.round(32 * u)}px ${MONO}`;
  pen.textAlign = 'left';
  pen.textBaseline = 'alphabetic';
  pen.fillText(words.kind, 84 * u, 224 * u);

  // What she is good at, and what she is not.
  words.stats.forEach(([name, value], index) => {
    const x = (72 + (index % 3) * 285.3) * u;
    const y = (848 + Math.floor(index / 3) * 96) * u;

    pen.strokeStyle = 'rgba(244, 241, 236, 0.16)';
    pen.lineWidth = 2 * u;
    rounded(pen, x + 5 * u, y, 275 * u, 84 * u, 12 * u);
    pen.stroke();
    pen.fillStyle = QUIET;
    pen.font = `600 ${Math.round(31 * u)}px ${MONO}`;
    pen.textAlign = 'left';
    pen.textBaseline = 'middle';
    pen.fillText(name, x + 20 * u, y + 44 * u);
    pen.fillStyle = value === 20 ? AMBER : value < 8 ? RED_LIGHT : PAPER;
    pen.font = `800 ${Math.round(48 * u)}px ${SANS}`;
    pen.textAlign = 'right';
    pen.fillText(`${value}`, x + 266 * u, y + 45 * u);
  });

  // Her gifts.
  words.gifts.forEach(([name, what], index) => {
    const y = (1090 + index * 58) * u;

    pen.fillStyle = AMBER;
    pen.beginPath();
    pen.moveTo(90 * u, y - 11 * u);
    pen.lineTo(101 * u, y);
    pen.lineTo(90 * u, y + 11 * u);
    pen.lineTo(79 * u, y);
    pen.fill();
    pen.textAlign = 'left';
    pen.textBaseline = 'middle';
    pen.fillStyle = PAPER;
    pen.font = `700 ${Math.round(34 * u)}px ${SANS}`;
    pen.fillText(name, 120 * u, y + 2 * u);

    const named = pen.measureText(`${name} `).width;

    pen.fillStyle = SOFT;
    pen.font = `500 ${Math.round(34 * u)}px ${SANS}`;
    pen.fillText(what, 120 * u + named, y + 2 * u);
  });

  pen.strokeStyle = 'rgba(244, 241, 236, 0.16)';
  pen.lineWidth = 2 * u;
  pen.beginPath();
  pen.moveTo(77 * u, 1212 * u);
  pen.lineTo(923 * u, 1212 * u);
  pen.stroke();

  // The line at the foot: a small die, and what it has to say.
  pen.strokeStyle = tone === PAPER ? GOLD : tone;
  pen.lineWidth = 3 * u;
  hexagon(pen, 104 * u, 1276 * u, 26 * u);
  pen.stroke();
  pen.beginPath();
  pen.moveTo(104 * u, 1262 * u);
  pen.lineTo(116 * u, 1284 * u);
  pen.lineTo(92 * u, 1284 * u);
  pen.closePath();
  pen.stroke();
  pen.font = `600 ${Math.round(33 * u)}px ${MONO}`;
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  pen.fillStyle = tone;
  pen.fillText(
    roll === null || outcome === null
      ? words.ask
      : `${words.pet}: ${roll} · ${words.outcomes[outcome]}`,
    150 * u,
    1278 * u,
  );
};

/** Prints the back: a lattice, and her eye in the middle of it. */
const printBack = (pen: CanvasRenderingContext2D): void => {
  const [wide, high] = NARROW.size;

  pen.fillStyle = '#131316';
  pen.fillRect(0, 0, wide, high);
  pen.save();
  rounded(pen, 30, 30, wide - 60, high - 60, 16);
  pen.clip();
  pen.strokeStyle = 'rgba(215, 55, 77, 0.3)';
  pen.lineWidth = 1.5;

  for (let line = -high; line < wide + high; line += 34) {
    pen.beginPath();
    pen.moveTo(line, 0);
    pen.lineTo(line + high, high);
    pen.moveTo(line, 0);
    pen.lineTo(line - high, high);
    pen.stroke();
  }

  pen.restore();
  pen.strokeStyle = RED;
  pen.lineWidth = 4;
  rounded(pen, 14, 14, wide - 28, high - 28, 20);
  pen.stroke();
  pen.lineWidth = 1.5;
  rounded(pen, 30, 30, wide - 60, high - 60, 16);
  pen.stroke();

  // Her eye: an almond of amber with its slit.
  pen.fillStyle = '#131316';
  pen.beginPath();
  pen.arc(wide / 2, high / 2, 112, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = RED;
  pen.lineWidth = 3;
  pen.stroke();
  pen.fillStyle = AMBER;
  pen.beginPath();
  pen.moveTo(wide / 2 - 82, high / 2);
  pen.quadraticCurveTo(wide / 2, high / 2 - 74, wide / 2 + 82, high / 2);
  pen.quadraticCurveTo(wide / 2, high / 2 + 74, wide / 2 - 82, high / 2);
  pen.fill();
  pen.fillStyle = '#131316';
  pen.beginPath();
  pen.ellipse(wide / 2, high / 2, 9, 34, 0, 0, Math.PI * 2);
  pen.fill();
};

/**
 * Ravenna's character card, as a game of roles would print it: her
 * portrait, alive in its window, her name, what she is, six numbers for
 * what she is good at, and her gifts. The card turns over when she
 * arrives and tilts under the pointer, and a foil shine crosses it. A pet
 * is rolled for with a twenty-sided die: mostly she lets it happen, a
 * twenty is a triumph, and on a one she looks away.
 */
const card: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears, clock } = model;
  const layout = stage.narrow ? NARROW : WIDE;
  const [faceWide, faceHigh] = layout.size;
  const [left, top, right, bottom] = layout.window;
  const facePage = document.createElement('canvas');
  const backPage = document.createElement('canvas');
  const facePen = facePage.getContext('2d');
  const backPen = backPage.getContext('2d');
  const face = new CanvasTexture(facePage);
  const back = new CanvasTexture(backPage);
  const windowShape = (right - left) / (bottom - top);
  const portrait = new WebGLRenderTarget(4, 4, { samples: 4 });
  // Her portrait: lit as her 3D look is, from close.
  const sitting = new Scene();
  const lens = new PerspectiveCamera(22, windowShape, 0.1, 40);
  const key = new DirectionalLight(0xfff1de, 5.4);
  const rim = new DirectionalLight(0xff4d79, 3.2);
  const cool = new DirectionalLight(0x8fa6ee, 2.2);
  const fill = new PointLight(0xffffff, 2.4, 12);
  // The table the card is on.
  const table = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 40);
  const lamp = new DirectionalLight(0xffffff, 2.6);
  const tilt = new Vector2();
  const stuff = new ShaderMaterial({
    uniforms: {
      tFace: { value: face },
      tBack: { value: back },
      tPortrait: { value: portrait.texture },
      uWindow: {
        value: new Vector4(
          left / faceWide,
          1 - bottom / faceHigh,
          right / faceWide,
          1 - top / faceHigh,
        ),
      },
      uTilt: { value: tilt },
      uFoil: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: CARD_VERTEX,
    fragmentShader: CARD_FRAGMENT,
    side: DoubleSide,
    transparent: true,
  });
  const sheet = new Mesh(new PlaneGeometry(CARD.wide, CARD.high), stuff);
  const held = new Group();
  // The die: red, with its edges drawn.
  const dieShape = new IcosahedronGeometry(1, 0);
  const dieEdges = new EdgesGeometry(dieShape);
  const dieStuff = new MeshStandardMaterial({
    color: 0xc92f45,
    roughness: 0.35,
    flatShading: true,
  });
  const dieLine = new LineBasicMaterial({ color: 0xffd9de });
  const die = new Group();
  const spin = new Quaternion();
  const landed = new Quaternion();
  const axis = new Vector3(0.6, 0.7, -0.4).normalize();
  const spot = new Vector3();
  const pose = { headX: 0, headY: 0, lids: 1, tiltX: 0, tiltY: 0 };
  const said: Said = { locale: stage.locale, roll: null };
  let printed = false;
  let arrivedAt = 0;
  let rolledAt = -Infinity;
  let roll = 0;

  facePage.width = faceWide;
  facePage.height = faceHigh;
  [backPage.width, backPage.height] = NARROW.size;
  [face, back].forEach((texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  });

  if (backPen) {
    printBack(backPen);
    back.needsUpdate = true;
  }

  // The fonts may not be there for the first print: it is done again
  // when they are.
  void Promise.all(
    [
      `italic 600 100px ${SERIF}`,
      `600 30px ${MONO}`,
      `800 50px ${MONO}`,
      `700 30px ${SANS}`,
      `800 50px ${SANS}`,
    ].map((font) => document.fonts.load(font)),
  ).then(
    () => {
      printed = false;
    },
    () => undefined,
  );

  key.position.set(2.5, 3, 5);
  rim.position.set(-4, 2.5, -3.5);
  cool.position.set(4, 3, -3);
  fill.position.set(-0.5, -0.4, 3.2);
  sitting.add(
    new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.2),
    key,
    rim,
    cool,
    fill,
  );
  lens.position.set(0.02, 0.56, 5.3);
  lens.lookAt(0.02, 0.44, 0);

  die.add(new Mesh(dieShape, dieStuff), new LineSegments(dieEdges, dieLine));
  die.visible = false;
  // One of its faces is turned to whoever looks when it lands.
  landed.setFromUnitVectors(
    new Vector3()
      .fromBufferAttribute(dieShape.getAttribute('normal'), 0)
      .normalize(),
    new Vector3(0, 0, 1),
  );
  held.add(sheet, die);
  lamp.position.set(-2, 3, 5);
  table.add(held, lamp, new HemisphereLight(0xffffff, 0x2a0d15, 1.3));
  camera.position.set(0, 0, 8.4);

  return {
    ready: () => studio.furry(),
    arrive: (now) => {
      arrivedAt = now;
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const rolled = (now - rolledAt) / 1000;
      const settled = rolled >= TUMBLE && rolled < STAYS;
      const outcome = roll ? outcomeOf(roll) : null;
      // What the die came up with shows at the foot once it has landed.
      const result = roll && rolled >= TUMBLE ? roll : null;

      if (!printed || said.locale !== stage.locale || said.roll !== result) {
        said.locale = stage.locale;
        said.roll = result;
        printed = true;

        if (facePen) {
          printFace(facePen, stage.narrow, said);
          face.needsUpdate = true;
        }
      }

      stage.begin();
      studio.wear((part) => (part.kind === 'shadow' ? null : undefined), true);
      sitting.add(cat);

      // In her portrait she is alive: she follows the pointer, blinks,
      // and takes the roll as it comes.
      const ignoring = settled && outcome === 'fumble';
      const pleased = settled && (outcome === 'hit' || outcome === 'crit');
      const wantX = ignoring
        ? 1.5
        : pointer.inside
          ? pointer.x
          : Math.sin(time * 0.6) * 0.5;
      const wantY = pointer.inside ? -pointer.y : Math.sin(time * 0.43) * 0.2;
      const lids = ignoring || pleased || time % 4.2 < 0.13 ? 0.06 : 1;

      pose.headY += (wantX * 0.5 - pose.headY) * 0.08;
      pose.headX += (wantY * 0.22 - pose.headX) * 0.08;
      pose.lids += (lids - pose.lids) * 0.4;
      head.rotation.set(pose.headX, pose.headY, -pose.headY * 0.18);
      cat.rotation.y = -0.14 + pose.headY * 0.22;
      tail.rotation.z = Math.sin(time * 1.7) * 0.12;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      eyes.forEach((eye, index) => {
        eye.rotation.y =
          (index === 0 ? -1 : 1) * 0.26 + clamp(wantX, -1, 1) * 0.12;
        eye.scale.y = pose.lids;
      });
      clock.value = time;

      const high = Math.max(
        64,
        Math.round(stage.height * (stage.narrow ? 0.62 : 0.42)),
      );
      const wide = Math.round(high * windowShape);

      if (portrait.width !== wide || portrait.height !== high) {
        portrait.setSize(wide, high);
      }

      renderer.setRenderTarget(portrait);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(sitting, lens);
      renderer.setRenderTarget(null);

      // The card: turning over as she arrives, then tilting where it is
      // pressed, or swaying on its own so the shine is seen to cross it.
      const turned = smooth(0, FLIP, since);
      const wantTiltX = pointer.inside
        ? pointer.x * 0.34
        : Math.sin(time * 1.15) * 0.2;
      const wantTiltY = pointer.inside
        ? pointer.y * 0.24
        : Math.sin(time * 0.8 + 1) * 0.09;

      pose.tiltX += (wantTiltX - pose.tiltX) * 0.1;
      pose.tiltY += (wantTiltY - pose.tiltY) * 0.1;
      held.rotation.set(
        -pose.tiltY,
        pose.tiltX + (1 - turned) * Math.PI,
        (1 - turned) * 0.12,
      );
      held.position.set(0, Math.sin(time * 1.3) * 0.03, 0);
      held.scale.setScalar(0.86 + 0.14 * smooth(0, FLIP, since));
      tilt.set(pose.tiltX, pose.tiltY);
      stuff.uniforms.uTime.value = time;
      // A twenty sets the whole foil alight for as long as the die stays.
      stuff.uniforms.uFoil.value =
        outcome === 'crit'
          ? smooth(TUMBLE, TUMBLE + 0.15, rolled) *
            (1 - smooth(STAYS - 0.6, STAYS, rolled))
          : 0;

      // The die tumbles in from the side and lands by her portrait.
      die.visible = rolled < STAYS + 0.25;

      if (die.visible) {
        const fall = clamp(rolled / TUMBLE);
        const bounce = Math.abs(Math.sin(fall * Math.PI * 2.5)) * (1 - fall);

        die.position.set(
          (stage.narrow ? 0.72 : 0.78) + (1 - fall) ** 2 * 1.6,
          (stage.narrow ? -0.62 : 0.2) + bounce * 0.9,
          0.5 + bounce * 0.5,
        );
        spin.setFromAxisAngle(axis, (1 - fall) ** 2 * 16);
        die.quaternion.copy(spin).multiply(landed);
        die.scale.setScalar(
          (stage.narrow ? 0.5 : 0.36) *
            smooth(0, 0.12, rolled) *
            (1 - smooth(STAYS, STAYS + 0.25, rolled)),
        );
      }

      camera.aspect = stage.width / stage.height;
      camera.updateProjectionMatrix();
      renderer.render(table, camera);
      stage.show();

      // The number the die shows: any, while it tumbles, then its own.
      if (die.visible && rolled < STAYS) {
        const shown = settled ? roll : 1 + (Math.floor(now / 55) % 20);
        const size = Math.round((stage.narrow ? 105 : 62) * stage.unit);

        die.getWorldPosition(spot).project(camera);

        const x = (spot.x * 0.5 + 0.5) * stage.width;
        const y = (0.5 - spot.y * 0.5) * stage.height + size * 0.04;

        pen.font = `800 ${size}px ${MONO}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.lineJoin = 'round';
        pen.lineWidth = size * 0.22;
        pen.strokeStyle = 'rgba(70, 10, 20, 0.9)';
        pen.fillStyle = settled && outcome === 'crit' ? AMBER : PAPER;
        pen.globalAlpha = settled ? 1 : 0.75;
        pen.strokeText(`${shown}`, x, y);
        pen.fillText(`${shown}`, x, y);
        pen.globalAlpha = 1;
      }
    },
    pet: (now) => {
      rolledAt = now;
      roll = 1 + Math.floor(Math.random() * 20);
    },
    dispose: () => {
      sitting.remove(cat);
      [face, back, portrait, sheet.geometry, stuff].forEach((made) =>
        made.dispose(),
      );
      [dieShape, dieEdges, dieStuff, dieLine].forEach((made) => made.dispose());
      [key, rim, cool, fill, lamp].forEach((made) => made.dispose());
    },
  };
};

export default card;
