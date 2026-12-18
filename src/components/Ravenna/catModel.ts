import {
  BufferAttribute,
  CanvasTexture,
  Color,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  Quaternion,
  Shape,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

/** The parts of the cat that move on their own. */
export interface CatModel {
  cat: Group;
  head: Group;
  tail: Group;
  /** Each eye turns towards what she looks at, and closes when she blinks. */
  eyes: Group[];
  ears: Group[];
  /** The fur of each part that moves: where its hairs are pushed to. */
  fur: Record<FurPart, Fur>;
  /** The time her fur goes by, in seconds: it stirs a little on its own. */
  clock: { value: number };
  /** How much of her fur has grown, from none to all of it. */
  grown: { value: number };
  /**
   * Her fur, still to grow: each of these grows it on one part of her. To
   * be called in order, a few at a time, so the page is never held.
   */
  grow: (() => void)[];
}

export type FurPart = 'body' | 'head' | 'tail';

/** The fur of a part of her. */
export interface Fur {
  /**
   * Where the tips of the hairs are pushed, as seen from the camera: down by
   * their weight, and behind when the part moves.
   */
  push: Vector3;
}

/** How a part of her is covered in fur. */
interface Coat {
  /** How many hairs, before the device's share is taken. */
  hairs: number;
  length: number;
  /** Where the fur is combed to, added to the way out of the skin. */
  flow: [number, number, number];
  /** How unruly it is. */
  mess?: number;
  /** How much lighter than the rest of her: the ruff is, a little. */
  light?: number;
  /**
   * How long the hair is at a spot, as a share of `length`: none where the
   * answer is zero.
   */
  grow?: (spot: Vector3) => number;
}

/** What the sampler takes to place things the same way each time. */
interface Seeded {
  setRandomGenerator: (random: () => number) => void;
}

const SKIN = 0x0b090d;
const PINK = 0xd9607c;
const UP = new Vector3(0, 1, 0);
/** How long her fur is, as a share of what each part asks for. */
const LONG = 0.62;
/** How much her fur stands off the skin: less, and it lies flatter. */
const LIFT = 0.42;

/** The same numbers on every visit: her fur does not change between two. */
const seeded = (seed: number) => () => {
  let next = (seed += 0x6d2b79f5);

  next = Math.imul(next ^ (next >>> 15), next | 1);
  next ^= next + Math.imul(next ^ (next >>> 7), next | 61);

  return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
};

/** One hair: a thin spike, dark at the root and lighter towards the tip. */
const hairGeometry = (): BufferGeometry => {
  const hair = new ConeGeometry(1, 1, 3, 3, true);

  hair.translate(0, 0.5, 0);

  const spots = hair.getAttribute('position');
  const shades = new Float32Array(spots.count * 3);

  for (let index = 0; index < spots.count; index += 1) {
    shades.fill(
      0.13 + 0.66 * spots.getY(index) ** 1.6,
      index * 3,
      index * 3 + 3,
    );
  }

  hair.setAttribute('color', new BufferAttribute(shades, 3));

  return hair;
};

/**
 * An ear seen from the front, for one side of the head. The torn one has a
 * nick near its tip, on its outer edge.
 */
const earShape = (side: number, torn: boolean): Shape => {
  const ear = new Shape();
  // Drawn for the right of the picture, and mirrored for the left.
  const at = (x: number) => x * side;

  ear.moveTo(at(-0.3), 0);
  ear.lineTo(at(0.3), 0);

  if (torn) {
    ear.quadraticCurveTo(at(0.32), 0.3, at(0.2), 0.46);
    ear.lineTo(at(0.08), 0.41);
    ear.lineTo(at(0.13), 0.56);
    ear.lineTo(at(0.04), 0.66);
  } else {
    ear.quadraticCurveTo(at(0.3), 0.42, at(0.04), 0.66);
  }

  ear.quadraticCurveTo(at(-0.22), 0.38, at(-0.3), 0);

  return ear;
};

/**
 * The picture of an eye, for the front of a ball: an amber iris with its
 * fibres, a dark rim, a slit and a glint. Her right eye also has its two
 * brown specks.
 */
const eyeTexture = (specks: boolean): CanvasTexture => {
  const canvas = document.createElement('canvas');

  canvas.width = 512;
  canvas.height = 256;

  const pen = canvas.getContext('2d');

  if (pen) {
    const random = seeded(specks ? 7 : 11);
    // The front of the ball is the left half of the picture, around (128, 128).
    const iris = pen.createRadialGradient(128, 128, 12, 128, 128, 104);

    iris.addColorStop(0, '#ffd23a');
    iris.addColorStop(0.5, '#f2b326');
    iris.addColorStop(0.86, '#c97d16');
    iris.addColorStop(1, '#3a2208');
    pen.fillStyle = '#050307';
    pen.fillRect(0, 0, 512, 256);
    pen.fillStyle = iris;
    pen.beginPath();
    pen.arc(128, 128, 104, 0, Math.PI * 2);
    pen.fill();

    // The fibres of the iris, from the slit outwards.
    for (let fibre = 0; fibre < 150; fibre += 1) {
      const turn = random() * Math.PI * 2;
      const from = 22 + random() * 24;
      const to = 70 + random() * 30;

      pen.strokeStyle =
        random() > 0.5 ? 'rgba(120, 66, 10, 0.3)' : 'rgba(255, 236, 140, 0.3)';
      pen.lineWidth = 0.6 + random() * 1.4;
      pen.beginPath();
      pen.moveTo(128 + Math.cos(turn) * from, 128 + Math.sin(turn) * from);
      pen.lineTo(128 + Math.cos(turn) * to, 128 + Math.sin(turn) * to);
      pen.stroke();
    }

    if (specks) {
      pen.fillStyle = '#5f3210';
      pen.beginPath();
      pen.ellipse(72, 162, 13, 9, 0.5, 0, Math.PI * 2);
      pen.ellipse(100, 190, 9, 6, -0.3, 0, Math.PI * 2);
      pen.fill();
    }

    pen.fillStyle = '#040205';
    pen.beginPath();
    pen.ellipse(128, 128, 21, 78, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = 'rgba(255, 255, 255, 0.9)';
    pen.beginPath();
    pen.ellipse(100, 84, 15, 11, -0.5, 0, Math.PI * 2);
    pen.fill();
  }

  const texture = new CanvasTexture(canvas);

  texture.colorSpace = SRGBColorSpace;

  return texture;
};

/** A soft dark spot for the floor under her. */
const shadowTexture = (): CanvasTexture => {
  const canvas = document.createElement('canvas');

  canvas.width = 128;
  canvas.height = 128;

  const pen = canvas.getContext('2d');

  if (pen) {
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);

    fade.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  }

  return new CanvasTexture(canvas);
};

/**
 * The stuff her fur is made of, for one part of her. Each hair is lit like
 * the skin it grows from, so the light draws her shape and not every hair;
 * and its tip is pushed by its weight and by how the part moves, more the
 * longer it is, while its root stays put.
 */
const coatOf = (
  fur: Fur,
  clock: { value: number },
  grown: { value: number },
): Material => {
  const coat = new MeshStandardMaterial({
    color: 0x2a262e,
    roughness: 0.55,
    vertexColors: true,
  });

  coat.onBeforeCompile = (shader) => {
    shader.uniforms.uPush = { value: fur.push };
    shader.uniforms.uClock = clock;
    shader.uniforms.uGrown = grown;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aSkin;
        uniform vec3 uPush;
        uniform float uClock;
        uniform float uGrown;`,
      )
      .replace(
        '#include <defaultnormal_vertex>',
        `#include <defaultnormal_vertex>
        transformedNormal = normalize(
          mix(normalize(transformedNormal), normalMatrix * aSkin, 0.55)
        );`,
      )
      .replace(
        '#include <project_vertex>',
        `vec3 root = instanceMatrix[3].xyz;
        // Growing, no two hairs start at the same time.
        float late = fract(sin(dot(root, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float lengthNow = smoothstep(0.0, 1.0, clamp(uGrown * 1.7 - late * 0.7, 0.0, 1.0));
        vec4 mvPosition = instanceMatrix * vec4(transformed * vec3(1.0, lengthNow, 1.0), 1.0);
        float reach = length(instanceMatrix[1].xyz);
        float tip = position.y * position.y;
        // A little air: no two hairs stir at the same time.
        vec3 stir = vec3(
          sin(uClock * 1.3 + root.x * 9.0 + root.y * 7.0),
          0.0,
          cos(uClock * 1.1 + root.z * 8.0 + root.y * 5.0)
        ) * 0.006;

        mvPosition = modelViewMatrix * mvPosition;
        mvPosition.xyz += (uPush + stir) * tip * reach;
        gl_Position = projectionMatrix * mvPosition;`,
      );
  };

  return coat;
};

const ball = (
  radius: number,
  material: Material,
  scale: [number, number, number] = [1, 1, 1],
): Mesh => {
  const mesh = new Mesh(new SphereGeometry(radius, 48, 32), material);

  mesh.scale.set(...scale);

  return mesh;
};

const placed = <Part extends Mesh | Group>(
  part: Part,
  x: number,
  y: number,
  z: number,
): Part => {
  part.position.set(x, y, z);

  return part;
};

/**
 * Ravenna in three dimensions: a long-haired black cat, sitting, with amber
 * eyes. Under the fur she is a few plain shapes; over them grow tens of
 * thousands of hairs, each combed the way fur falls on that part of a cat.
 * Hers alone, on her right (the left of the picture): the nick in the ear
 * and two brown specks in the eye under it.
 *
 * `share` is how much of the fur a device gets: all of it, or less on a
 * small screen.
 */
export const buildCat = (share = 1): CatModel => {
  const skin = new MeshStandardMaterial({ color: SKIN, roughness: 0.9 });
  const clock = { value: 0 };
  const grown = { value: 1 };
  const fur: Record<FurPart, Fur> = {
    body: { push: new Vector3() },
    head: { push: new Vector3() },
    tail: { push: new Vector3() },
  };
  const coats: Record<FurPart, Material> = {
    body: coatOf(fur.body, clock, grown),
    head: coatOf(fur.head, clock, grown),
    tail: coatOf(fur.tail, clock, grown),
  };
  const pink = new MeshStandardMaterial({ color: PINK, roughness: 0.6 });
  const leather = new MeshPhysicalMaterial({
    color: 0x2a1c22,
    roughness: 0.35,
    clearcoat: 0.6,
  });
  const lid = new MeshStandardMaterial({ color: 0x060508, roughness: 1 });
  const whisker = new MeshBasicMaterial({
    color: 0xece7f2,
    transparent: true,
    opacity: 0.62,
  });
  const hair = hairGeometry();
  const random = seeded(2026);

  const grow: (() => void)[] = [];

  /**
   * Adds a part of her to a group, and leaves its fur to be grown after:
   * growing all of it in one go would hold the page for a moment.
   */
  const furry = <Part extends Mesh>(
    home: Group,
    part: Part,
    cover: Coat,
    coat: FurPart = 'body',
  ): Part => {
    home.add(part);
    part.updateMatrix();
    grow.push(() => pelt(home, part, cover, coat));

    return part;
  };
  /** Grows the fur of a part: a hair on each of the spots picked on it. */
  const pelt = (home: Group, part: Mesh, cover: Coat, coat: FurPart): void => {
    const sampler = new MeshSurfaceSampler(part);

    // Its types do not list this yet: the same hairs on every visit.
    (sampler as unknown as Seeded).setRandomGenerator(random);
    sampler.build();
    const hairs = Math.round(cover.hairs * share);
    const strands = hair.clone();
    const fleece = new InstancedMesh(strands, coats[coat], hairs);
    const skins = new Float32Array(hairs * 3);
    const shade = new Color();
    const spot = new Vector3();
    const out = new Vector3();
    const way = new Vector3();
    const turn = new Quaternion();
    const size = new Vector3();
    const place = new Matrix4();
    const flow = new Vector3(...cover.flow);
    const mess = cover.mess ?? 0.3;
    let grown = 0;
    const facing = new Matrix3().getNormalMatrix(part.matrix);

    for (let index = 0; index < hairs; index += 1) {
      sampler.sample(spot, out);
      spot.applyMatrix4(part.matrix);
      out.applyMatrix3(facing).normalize();

      const long = cover.grow ? cover.grow(spot) : 1;

      if (long > 0) {
        way
          .set(random() - 0.5, random() - 0.5, random() - 0.5)
          .multiplyScalar(mess)
          .addScaledVector(out, LIFT)
          .add(flow)
          .normalize();
        turn.setFromUnitVectors(UP, way);
        size.set(
          0.007 + random() * 0.006,
          cover.length * LONG * long * (0.65 + random() * 0.7),
          0.007 + random() * 0.006,
        );
        place.compose(spot, turn, size);
        fleece.setMatrixAt(grown, place);
        out.toArray(skins, grown * 3);
        // No two hairs the same black, and a few of them rusty or grey.
        const tone = (0.55 + random() * 0.45) * (cover.light ?? 1);
        const odd = random();

        if (odd > 0.985) {
          shade.setRGB(tone * 1.7, tone * 1.6, tone * 1.7);
        } else if (odd > 0.94) {
          shade.setRGB(tone * 1.25, tone * 0.95, tone * 0.85);
        } else {
          shade.setRGB(tone, tone, tone * 1.04);
        }

        fleece.setColorAt(grown, shade);
        grown += 1;
      }
    }

    fleece.count = grown;
    strands.setAttribute('aSkin', new InstancedBufferAttribute(skins, 3));
    // Her hairs go past the box of one of them: she is always drawn.
    fleece.frustumCulled = false;
    home.add(fleece);
  };

  const cat = new Group();
  const head = placed(new Group(), 0, 0.5, 0.1);
  const tail = placed(new Group(), 0.22, -1.2, -0.3);
  const eyes: Group[] = [];
  const ears: Group[] = [];

  // Her body: a pear turned on itself. The fur hangs, longer on the chest.
  const outline = new SplineCurve([
    new Vector2(0, -1.34),
    new Vector2(0.5, -1.32),
    new Vector2(0.66, -1.1),
    new Vector2(0.66, -0.8),
    new Vector2(0.56, -0.46),
    new Vector2(0.44, -0.16),
    new Vector2(0.36, 0.06),
    new Vector2(0.3, 0.22),
  ]);
  const body = new Mesh(new LatheGeometry(outline.getPoints(30), 56), skin);

  body.scale.z = 0.92;
  furry(cat, body, {
    hairs: 15000,
    length: 0.2,
    flow: [0, -0.95, 0.05],
    grow: (spot) => (spot.z > 0.05 && spot.y > -0.75 ? 1.7 : 1),
  });
  // The ruff: the long fur under her chin. What it grows on stays inside
  // the line from her chest to her head: the fur is the collar, not a ring
  // of its own around her neck.
  furry(cat, placed(ball(0.36, skin, [1.0, 0.62, 0.96]), 0, -0.02, 0.05), {
    hairs: 7000,
    length: 0.34,
    flow: [0, -0.8, 0.15],
    mess: 0.4,
    light: 1.3,
  });

  [-1, 1].forEach((side) => {
    furry(
      cat,
      placed(ball(0.36, skin, [0.95, 1.05, 1.2]), side * 0.44, -1, 0),
      {
        hairs: 2600,
        length: 0.17,
        flow: [side * 0.2, -0.8, 0.1],
      },
    );

    // Paws, front and hind: her legs are under the fur of her chest.
    furry(
      cat,
      placed(ball(0.15, skin, [1.05, 0.62, 1.3]), side * 0.18, -1.26, 0.62),
      { hairs: 900, length: 0.05, flow: [0, -0.2, 0.9], mess: 0.2 },
    );
    furry(
      cat,
      placed(ball(0.15, skin, [1, 0.6, 1.4]), side * 0.58, -1.27, 0.26),
      { hairs: 800, length: 0.05, flow: [0, -0.2, 0.9], mess: 0.2 },
    );
  });

  // Her tail goes round to the right of the picture and up: the fur stands
  // out all around it, like a bottle brush.
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.7, -0.02, 0.1),
    new Vector3(1.08, 0.34, 0.26),
    new Vector3(1.1, 0.86, 0.34),
    new Vector3(0.86, 1.26, 0.36),
    new Vector3(0.66, 1.36, 0.36),
  ]);

  furry(
    tail,
    new Mesh(new TubeGeometry(curve, 56, 0.1, 20), skin),
    {
      hairs: 11000,
      length: 0.26,
      flow: [0, -0.12, 0],
      mess: 0.5,
    },
    'tail',
  );
  furry(
    tail,
    placed(ball(0.1, skin), 0.66, 1.36, 0.36),
    {
      hairs: 900,
      length: 0.24,
      flow: [-0.3, 0.3, 0],
      mess: 0.5,
    },
    'tail',
  );
  cat.add(tail);

  // Her head: short fur on the face, none on the eyes or the nose, and long
  // on the cheeks.
  const onFace = (spot: Vector3): number => {
    const toEye = Math.min(
      Math.hypot(spot.x - 0.27, spot.y - 0.04, spot.z - 0.52),
      Math.hypot(spot.x + 0.27, spot.y - 0.04, spot.z - 0.52),
    );
    const toNose = Math.hypot(spot.x, spot.y + 0.17, spot.z - 0.62);

    if (toEye < 0.21 || toNose < 0.09) {
      return 0;
    }

    if (spot.z > 0.3 && spot.y > -0.3) {
      return 0.45;
    }

    return Math.abs(spot.x) > 0.36 && spot.y < 0.05 ? 1.9 : 1;
  };

  furry(
    head,
    ball(0.64, skin, [1.1, 0.93, 0.98]),
    {
      hairs: 15000,
      length: 0.13,
      flow: [0, -0.4, -0.3],
      grow: onFace,
    },
    'head',
  );
  // Her cheeks only fill the side of her face out, at the height of the
  // cheekbone: they do not hang under it. The pads her whiskers grow from
  // are small and flat, close together, with her chin under them.
  [-1, 1].forEach((side) => {
    furry(
      head,
      placed(ball(0.24, skin, [1.05, 0.68, 0.8]), side * 0.46, -0.2, 0.1),
      {
        hairs: 3800,
        length: 0.26,
        flow: [side * 0.7, -0.5, -0.1],
        mess: 0.4,
        grow: (spot) => (spot.z > 0.34 ? 0.3 : 1),
      },
      'head',
    );
    furry(
      head,
      placed(ball(0.1, skin, [1.2, 0.74, 0.62]), side * 0.082, -0.245, 0.575),
      {
        hairs: 900,
        length: 0.04,
        flow: [side * 0.3, -0.3, 0.3],
        mess: 0.2,
        grow: (spot) =>
          Math.hypot(spot.x, spot.y + 0.175, spot.z - 0.62) < 0.07 ? 0 : 1,
      },
      'head',
    );
  });
  furry(
    head,
    placed(ball(0.09, skin, [1.25, 0.7, 0.8]), 0, -0.345, 0.5),
    { hairs: 500, length: 0.05, flow: [0, -0.5, 0.2], mess: 0.2 },
    'head',
  );

  [-1, 1].forEach((side) => {
    const torn = side === -1;
    const ear = placed(new Group(), side * 0.42, 0.34, -0.04);
    const outer = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.08,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 4,
        curveSegments: 24,
      }),
      skin,
    );
    const inner = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.012,
        bevelEnabled: false,
        curveSegments: 24,
      }),
      pink,
    );

    furry(
      ear,
      outer,
      {
        hairs: 2600,
        length: 0.06,
        flow: [0, 0.5, 0],
        mess: 0.25,
        // Bare inside: that is where the pink shows.
        grow: (spot) =>
          spot.z > 0.09 && spot.y > 0.06 && Math.abs(spot.x) < 0.2 ? 0 : 1,
      },
      'head',
    );
    inner.scale.set(0.66, 0.66, 1);
    inner.position.set(side * 0.01, 0.06, 0.105);
    ear.add(inner);
    // The long hairs that grow at the mouth of the ear.
    furry(
      ear,
      placed(ball(0.1, skin, [1.6, 0.7, 0.5]), 0, 0.07, 0.1),
      {
        hairs: 420,
        length: 0.24,
        flow: [side * -0.3, 1.1, 0.25],
        mess: 0.35,
      },
      'head',
    );
    ear.rotation.set(-0.16, side * -0.32, side * -0.4);
    head.add(ear);
    ears.push(ear);
  });

  [-1, 1].forEach((side) => {
    const eye = placed(new Group(), side * 0.27, 0.04, 0.5);
    const picture = eyeTexture(side === -1);
    const glass = new MeshPhysicalMaterial({
      map: picture,
      emissive: 0xffffff,
      emissiveMap: picture,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });

    eye.add(ball(0.185, glass, [1, 0.94, 0.55]));
    eye.rotation.y = side * 0.26;
    head.add(
      placed(ball(0.21, lid, [1, 0.96, 0.42]), side * 0.27, 0.045, 0.47),
    );
    head.add(eye);
    eyes.push(eye);
  });

  // Her nose, of leather, and the mouth under it.
  head.add(placed(ball(0.05, leather, [1.15, 0.72, 0.7]), 0, -0.175, 0.635));

  [-1, 1].forEach((side) => {
    const smile = new Mesh(
      new TorusGeometry(0.055, 0.008, 8, 20, Math.PI),
      leather,
    );

    smile.rotation.z = Math.PI;
    head.add(placed(smile, side * 0.055, -0.24, 0.632));
  });

  [-1, 1].forEach((side) => {
    // Whiskers on each side of the muzzle, and two over each eye.
    [0.2, 0.05, -0.1, -0.24].forEach((rise) => {
      const path = new QuadraticBezierCurve3(
        new Vector3(side * 0.16, -0.245, 0.61),
        new Vector3(side * 0.7, -0.2 + rise * 0.6, 0.66),
        new Vector3(side * 1.18, -0.3 + rise, 0.42),
      );

      head.add(new Mesh(new TubeGeometry(path, 24, 0.0045, 6), whisker));
    });
    [0, 0.09].forEach((shift) => {
      const path = new QuadraticBezierCurve3(
        new Vector3(side * (0.2 + shift), 0.24, 0.52),
        new Vector3(side * (0.3 + shift), 0.52, 0.6),
        new Vector3(side * (0.46 + shift * 2), 0.72, 0.5),
      );

      head.add(new Mesh(new TubeGeometry(path, 16, 0.004, 6), whisker));
    });
  });

  cat.add(head);

  const shadow = new Mesh(
    new CircleGeometry(1.4, 40),
    new MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );

  shadow.rotation.x = -Math.PI / 2;
  cat.add(placed(shadow, 0.14, -1.35, 0.1));

  return { cat, head, tail, eyes, ears, fur, clock, grown, grow };
};
