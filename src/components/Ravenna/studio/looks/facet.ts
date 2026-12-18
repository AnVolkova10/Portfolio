import {
  ACESFilmicToneMapping,
  BufferGeometry,
  CircleGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  HemisphereLight,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Raycaster,
  Scene,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Curve,
  type ExtrudeGeometryOptions,
  type Shape,
  type Vector2,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';
import type { Part } from '../studio';

const MONO = "'JetBrains Mono Variable', Consolas, monospace";
/** How long she takes to unfold when she arrives, in seconds. */
const UNFOLD = 0.75;
/** Petted: how long she takes to fold away, and to unfold again. */
const FOLD_AWAY = 0.26;
const FOLD_BACK = 0.55;
const COUNT_MS = 1900;

const WORDS: Record<Locale, string> = { es: 'caras', en: 'faces' };
/** How wide an iris of paper is, as the ball of her eye measures. */
const IRIS = 0.156;

/**
 * How finely she is folded: how many sides a ball gets around and down, a
 * turned shape around and along, a tube along and around, and how many
 * steps the curve of an ear takes.
 */
interface Folding {
  ball: [number, number];
  turned: [number, number];
  tube: [number, number];
  ear: number;
}

/** The ways she is folded: each pet goes on to the next. */
const FOLDINGS: Folding[] = [
  { ball: [8, 5], turned: [8, 6], tube: [9, 5], ear: 2 },
  { ball: [6, 4], turned: [6, 5], tube: [7, 4], ear: 1 },
  { ball: [5, 4], turned: [5, 4], tube: [6, 3], ear: 1 },
  { ball: [12, 8], turned: [12, 9], tube: [14, 6], ear: 3 },
];

interface Shaped {
  type: string;
  parameters: {
    radius?: number;
    points?: Vector2[];
    path?: Curve<Vector3>;
    closed?: boolean;
    shapes?: Shape | Shape[];
    options?: ExtrudeGeometryOptions;
    tube?: number;
    arc?: number;
  };
}

/** The same numbers on every visit: she is folded the same way each time. */
const seeded = (seed: number) => () => {
  let next = (seed += 0x6d2b79f5);

  next = Math.imul(next ^ (next >>> 15), next | 1);
  next ^= next + Math.imul(next ^ (next >>> 7), next | 61);

  return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
};

/** A part of her made again with few faces: the shape, and no more. */
const foldedShape = (mesh: Mesh, folding: Folding): BufferGeometry | null => {
  const { type, parameters } = mesh.geometry as unknown as Shaped;

  if (type === 'SphereGeometry') {
    // A small ball needs fewer sides than her head does.
    const small = (parameters.radius ?? 1) < 0.17;
    const [around, down] = folding.ball;

    return new SphereGeometry(
      parameters.radius,
      small ? Math.max(4, around - 2) : around,
      small ? Math.max(3, down - 1) : down,
    );
  }

  if (type === 'LatheGeometry' && parameters.points) {
    const [around, along] = folding.turned;
    const all = parameters.points;
    const few = Array.from(
      { length: along + 1 },
      (_, step) => all[Math.round((step / along) * (all.length - 1))],
    );

    return new LatheGeometry(few, around);
  }

  if (type === 'TubeGeometry' && parameters.path) {
    const [along, around] = folding.tube;

    return new TubeGeometry(
      parameters.path,
      along,
      parameters.radius,
      around,
      parameters.closed,
    );
  }

  if (type === 'ExtrudeGeometry' && parameters.shapes) {
    return new ExtrudeGeometry(parameters.shapes, {
      ...parameters.options,
      curveSegments: folding.ear,
      bevelSegments: 1,
    });
  }

  if (type === 'TorusGeometry') {
    return new TorusGeometry(
      parameters.radius,
      parameters.tube,
      3,
      4,
      parameters.arc,
    );
  }

  return null;
};

/**
 * Gives every face of a shape what it needs to be folded on its own: its
 * middle, an edge to turn about, its turn in the unfolding and its own
 * shade of the paper.
 */
const faceByFace = (
  shape: BufferGeometry,
  place: Matrix4,
  tone: (random: () => number) => [number, number, number],
  random: () => number,
): BufferGeometry => {
  const faces = shape.index ? shape.toNonIndexed() : shape;
  const spots = faces.getAttribute('position');
  const middles = new Float32Array(spots.count * 3);
  const folds = new Float32Array(spots.count * 4);
  const tones = new Float32Array(spots.count * 3);
  const [one, two, three] = [new Vector3(), new Vector3(), new Vector3()];
  const middle = new Vector3();
  const edge = new Vector3();
  const onHer = new Vector3();

  if (faces !== shape) {
    shape.dispose();
  }

  for (let corner = 0; corner < spots.count; corner += 3) {
    one.fromBufferAttribute(spots, corner);
    two.fromBufferAttribute(spots, corner + 1);
    three.fromBufferAttribute(spots, corner + 2);
    middle.copy(one).add(two).add(three).divideScalar(3);
    edge.copy(two).sub(one);

    // The face at the tip of a ball has two corners in one place.
    if (edge.lengthSq() < 1e-8) {
      edge.copy(three).sub(one);
    }

    edge.normalize();
    onHer.copy(middle).applyMatrix4(place);

    const shade = tone(random);
    // From the floor up, and no two at quite the same time.
    const order = Math.min(
      1,
      Math.max(0, ((onHer.y + 1.4) / 3) * 0.85 + random() * 0.15),
    );

    for (let index = corner; index < corner + 3; index += 1) {
      middle.toArray(middles, index * 3);
      folds.set([edge.x, edge.y, edge.z, order], index * 4);
      tones.set(shade, index * 3);
    }
  }

  faces.setAttribute('aMiddle', new Float32BufferAttribute(middles, 3));
  faces.setAttribute('aFold', new Float32BufferAttribute(folds, 4));
  faces.setAttribute('color', new Float32BufferAttribute(tones, 3));

  return faces;
};

/**
 * The slit of an eye, and the two specks of her right one: paper cut-outs,
 * laid on the iris at `front`.
 */
const cutOuts = (
  specks: boolean,
  front: number,
): [BufferGeometry, BufferGeometry | null] => {
  const flat = (corners: number[][]): BufferGeometry =>
    new BufferGeometry().setAttribute(
      'position',
      new Float32BufferAttribute(corners.flat(), 3),
    );
  const slit = flat([
    [0, 0.132, front + 0.012],
    [-0.034, 0, front + 0.012],
    [0.034, 0, front + 0.012],
    [0, -0.132, front + 0.012],
    [0.034, 0, front + 0.012],
    [-0.034, 0, front + 0.012],
  ]);
  const speck = (x: number, y: number, size: number): number[][] => [
    [x - size, y - size * 0.6, front + 0.008],
    [x + size, y - size * 0.4, front + 0.008],
    [x, y + size * 0.8, front + 0.008],
  ];

  return [
    slit,
    specks
      ? flat([...speck(-0.095, -0.05, 0.03), ...speck(-0.05, -0.1, 0.022)])
      : null,
  ];
};

/**
 * Ravenna folded out of black paper: every part of her made again with a
 * few flat faces, each its own shade. She unfolds face by face when she
 * arrives. The pointer turns her like a thing held in the hand, all the
 * way round; each pet folds her away and out again with another number of
 * faces.
 */
const facet: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, tail, eyes } = model;
  const scene = new Scene();
  const uFold = { value: 0 };
  /** Makes a paper fold face by face. */
  const folding = (paper: MeshStandardMaterial): MeshStandardMaterial => {
    paper.onBeforeCompile = (shader) => {
      shader.uniforms.uFold = uFold;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec3 aMiddle;
          attribute vec4 aFold;
          uniform float uFold;`,
        )
        .replace(
          '#include <begin_vertex>',
          `// Each face turns about one of its edges into its place, the
          // ones nearest the floor first.
          float open = clamp(uFold * 2.2 - aFold.w * 1.2, 0.0, 1.0);

          open = 1.0 - pow(1.0 - open, 3.0);

          float angle = (1.0 - open) * 2.7;
          vec3 arm = position - aMiddle;

          arm = arm * cos(angle)
            + cross(aFold.xyz, arm) * sin(angle)
            + aFold.xyz * dot(aFold.xyz, arm) * (1.0 - cos(angle));

          vec3 transformed = aMiddle + arm * open;`,
        );
    };

    return paper;
  };
  const paper = folding(
    new MeshStandardMaterial({
      flatShading: true,
      vertexColors: true,
      roughness: 0.72,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  const amber = folding(
    new MeshStandardMaterial({
      flatShading: true,
      vertexColors: true,
      roughness: 0.5,
      emissive: 0xf29a00,
      emissiveIntensity: 0.22,
    }),
  );
  const dark = new MeshBasicMaterial({ color: 0x050307 });
  const brown = new MeshBasicMaterial({ color: 0x5f3210 });
  const crease = new LineBasicMaterial({
    color: 0x9a92ad,
    transparent: true,
    opacity: 0,
  });
  /** What mirrors a part of the model, for one way of folding her. */
  interface Piece {
    part: Part;
    shape: Mesh;
    lines: LineSegments | null;
    extras: Mesh[];
  }
  const foldings = new Map<number, { pieces: Piece[]; faces: number }>();
  const turn = { x: 0, y: -0.14 };
  let level = 0;
  let shown: { pieces: Piece[]; faces: number } | null = null;
  /** Where the fold is going: out to nothing, or in to her shape. */
  let fold = { from: 0, to: 1, at: 0, lasts: UNFOLD };
  let next: number | null = null;
  let countedAt = -Infinity;
  const probe = new Raycaster();

  const key = new DirectionalLight(0xfff1de, 5.4);
  const rim = new DirectionalLight(0xff4d79, 3.2);
  const cool = new DirectionalLight(0x8fa6ee, 3.6);
  const fill = new PointLight(0xffffff, 2.2, 12);

  key.position.set(2.5, 3.4, 5);
  rim.position.set(-4, 2.5, -3);
  cool.position.set(4, 3, -2.5);
  fill.position.set(-0.6, -0.5, 3.4);
  scene.add(new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.3), key, rim, cool, fill);

  /**
   * An iris of paper for an eye: a flat shape of a few sides, laid on the
   * faces her head has around that eye, which are not where the ball was.
   */
  const irisOn = (eye: Part, head: Piece[], sides: number): BufferGeometry => {
    const faces = head
      .filter(({ part }) => part.home === 'head' && part.kind === 'fur')
      .map(({ shape }) => shape);
    const to = new Matrix4().copy(eye.mesh.matrixWorld).invert();
    const from = new Vector3();
    const ahead = new Vector3();
    let front = 0.12;

    // Looked at from the front, at its middle and around its edge: the
    // paper goes just over the face that stands out the most.
    for (let step = 0; step < 9; step += 1) {
      const turn = (step / 8) * Math.PI * 2;
      const reach = step === 8 ? 0 : IRIS;

      from
        .set(Math.cos(turn) * reach, Math.sin(turn) * reach, 4)
        .applyMatrix4(eye.mesh.matrixWorld);
      ahead
        .set(Math.cos(turn) * reach, Math.sin(turn) * reach, 0)
        .applyMatrix4(eye.mesh.matrixWorld)
        .sub(from)
        .normalize();
      probe.set(from, ahead);

      const hit = probe.intersectObjects(faces, false)[0];

      if (hit) {
        front = Math.max(front, hit.point.applyMatrix4(to).z);
      }
    }

    const iris = new CircleGeometry(IRIS, Math.max(6, sides));

    iris.scale(1, 0.95, 1);
    iris.translate(0, 0, front + 0.016);
    iris.userData.front = front + 0.016;

    return iris;
  };

  /** Folds every part of her one way, once. */
  const foldAll = (which: number) => {
    const known = foldings.get(which);

    if (known) {
      return known;
    }

    const random = seeded(31 + which);
    const pieces: Piece[] = [];
    let faces = 0;

    studio.rest();
    cat.updateMatrixWorld(true);

    const fromHer = new Matrix4().copy(cat.matrixWorld).invert();

    // Her eyes come last: they are laid on her head once it is folded.
    const inOrder = [
      ...studio.parts.filter(({ kind }) => kind !== 'eye'),
      ...studio.parts.filter(({ kind }) => kind === 'eye'),
    ];

    inOrder.forEach((part) => {
      // Her eyelids are left out: an eye of paper shuts by itself.
      if (
        part.kind === 'shadow' ||
        part.kind === 'whisker' ||
        part.kind === 'lid'
      ) {
        return;
      }

      const isEye = part.kind === 'eye';
      const low = isEye
        ? irisOn(part, pieces, FOLDINGS[which].ball[0])
        : foldedShape(part.mesh, FOLDINGS[which]);

      if (!low) {
        return;
      }

      const place = new Matrix4().multiplyMatrices(
        fromHer,
        part.mesh.matrixWorld,
      );
      const shape = new Mesh(
        faceByFace(
          low,
          place,
          (chance) => {
            const shade = 0.55 + chance() * 0.9;

            if (isEye) {
              return [0.8, 0.4 + chance() * 0.1, 0.02];
            }

            if (part.kind === 'pink' || part.kind === 'leather') {
              return [0.62 * shade, 0.13 * shade, 0.2 * shade];
            }

            // Black paper, a little violet, no two faces the same.
            return [0.021 * shade, 0.018 * shade, 0.027 * shade];
          },
          random,
        ),
        isEye ? amber : paper,
      );
      const lines = isEye
        ? null
        : new LineSegments(new EdgesGeometry(shape.geometry, 1), crease);
      const extras: Mesh[] = [];

      if (isEye) {
        const [slit, specks] = cutOuts(
          place.elements[12] < 0,
          low.userData.front as number,
        );

        extras.push(new Mesh(slit, dark));

        if (specks) {
          extras.push(new Mesh(specks, brown));
        }
      }

      [shape, lines, ...extras].forEach((thing) => {
        if (thing) {
          // Each goes where its part is, without hanging from the model.
          thing.matrixAutoUpdate = false;
          thing.matrixWorldAutoUpdate = false;
          thing.frustumCulled = false;
          thing.matrixWorld.copy(part.mesh.matrixWorld);
        }
      });
      faces += shape.geometry.getAttribute('position').count / 3;
      pieces.push({ part, shape, lines, extras });
    });

    const made = { pieces, faces };

    foldings.set(which, made);

    return made;
  };
  const put = (which: number) => {
    shown?.pieces.forEach(({ shape, lines, extras }) =>
      scene.remove(shape, ...(lines ? [lines] : []), ...extras),
    );
    shown = foldAll(which);
    shown.pieces.forEach(({ shape, lines, extras }) =>
      scene.add(shape, ...(lines ? [lines] : []), ...extras),
    );
    level = which;
  };

  put(0);

  return {
    arrive: (now) => {
      fold = { from: 0, to: 1, at: now, lasts: UNFOLD };
      next = null;
    },
    draw: (now) => {
      const time = now / 1000;
      const u = stage.unit;
      const gone = Math.min(1, (now - fold.at) / 1000 / fold.lasts);

      uFold.value = fold.from + (fold.to - fold.from) * gone;

      // Folded away, she is folded out again another way.
      if (gone === 1 && fold.to === 0 && next !== null) {
        put(next);
        next = null;
        fold = { from: 0, to: 1, at: now, lasts: FOLD_BACK };
        uFold.value = 0;
      }

      const open = uFold.value;

      stage.begin();
      scene.add(cat);
      // Her whiskers are not paper: they come once she is unfolded.
      studio.wear((part) =>
        part.kind === 'whisker' && open > 0.97 ? undefined : null,
      );

      // The pointer turns her like a thing held in the hand; left alone
      // she turns a little on her own, to show her faces to the light.
      const wantY = pointer.inside
        ? pointer.x * 1.7
        : -0.14 + Math.sin(time * 0.55) * 0.5;
      const wantX = pointer.inside
        ? -pointer.y * 0.5
        : Math.sin(time * 0.4) * 0.06;

      turn.y += (wantY - turn.y) * 0.1;
      turn.x += (wantX - turn.x) * 0.1;
      cat.rotation.set(turn.x, turn.y, 0);
      tail.rotation.z = Math.sin(time * 1.6) * 0.1;
      eyes.forEach((eye) => {
        eye.scale.y = time % 4.4 < 0.13 ? 0.08 : 1;
      });
      cat.updateMatrixWorld(true);
      crease.opacity = Math.max(0, (open - 0.9) * 10) * 0.2;
      shown?.pieces.forEach(({ part, shape, lines, extras }) => {
        shape.matrixWorld.copy(part.mesh.matrixWorld);

        lines?.matrixWorld.copy(shape.matrixWorld);
        extras.forEach((extra) => {
          extra.matrixWorld.copy(shape.matrixWorld);
          extra.visible = open > 0.97;
        });
      });

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.render(scene, stage.camera);
      stage.show();

      // Folded again, she says how many faces she has now.
      const counted = now - countedAt;

      if (!stage.narrow && shown && counted > 0 && counted < COUNT_MS) {
        const alpha =
          Math.min(1, counted / 200) * Math.min(1, (COUNT_MS - counted) / 400);

        pen.globalAlpha = alpha;
        pen.fillStyle = '#cfcac2';
        pen.font = `500 ${Math.round(26 * u)}px ${MONO}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillText(
          `${shown.faces} ${WORDS[stage.locale]}`,
          stage.width * 0.5,
          stage.height * 0.955,
        );
        pen.globalAlpha = 1;
      }
    },
    pet: (now) => {
      // A pet in the middle of a fold waits for the next one.
      if (next !== null || uFold.value < 1) {
        return;
      }

      next = (level + 1) % FOLDINGS.length;
      fold = { from: 1, to: 0, at: now, lasts: FOLD_AWAY };
      countedAt = now + (FOLD_AWAY + FOLD_BACK * 0.5) * 1000;
    },
    dispose: () => {
      scene.remove(cat);
      foldings.forEach(({ pieces }) =>
        pieces.forEach(({ shape, lines, extras }) => {
          shape.geometry.dispose();
          lines?.geometry.dispose();
          extras.forEach((extra) => extra.geometry.dispose());
        }),
      );
      [paper, amber, dark, brown, crease].forEach((material) =>
        material.dispose(),
      );
      [key, rim, cool, fill].forEach((light) => light.dispose());
    },
  };
};

export default facet;
