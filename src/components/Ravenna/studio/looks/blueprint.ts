import {
  BackSide,
  BufferGeometry,
  Color,
  EdgesGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  MeshBasicMaterial,
  NoBlending,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Curve,
  type Mesh,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';
import type { Part } from '../studio';

const RED = '#f0596d';
const AMBER = '#f4c531';
const MONO = "'JetBrains Mono Variable', Consolas, monospace";
/** How long her lines take to be drawn when she arrives, in seconds. */
const DRAWN_IN = 0.75;
const STAMP_MS = 1700;
/** Where a cat does not care to be touched: a pet there is not approved. */
const NOT_THERE: Subject[] = ['paws', 'tail', 'belly'];

/** What a note of the drawing is about. */
type Subject =
  | 'ear'
  | 'earTorn'
  | 'eye'
  | 'eyeSpecks'
  | 'nose'
  | 'whiskers'
  | 'head'
  | 'chest'
  | 'belly'
  | 'paws'
  | 'tail';

const WORDS: Record<
  Locale,
  {
    title: string;
    sheet: string;
    high: string;
    stamp: string;
    /** What the stamp says when she was touched where she does not like. */
    refused: string;
    /** What the drawing always says of her marks. */
    notes: Partial<Record<Subject, string>>;
    /** What it says of a part only while the pointer is on it. */
    asides: Record<Subject, string>;
  }
> = {
  es: {
    title: 'RAVENNA · GATA NEGRA',
    sheet: 'ESC. 1:4 · REV. 7 DE 9',
    high: '46 cm',
    stamp: 'APROBADA',
    refused: 'DESAPROBADA',
    notes: {
      earTorn: 'oreja der.: muesca',
      eyeSpecks: 'ojo der.: 2 manchas',
      whiskers: 'bigotes ×12',
      tail: 'cola: 30 cm',
    },
    asides: {
      ear: 'radar: gira 180°',
      earTorn: 'radar con muesca: anda igual',
      eye: 'visión nocturna',
      eyeSpecks: 'visión nocturna, con 2 pecas',
      nose: 'sensor húmedo',
      whiskers: 'miden si pasa por ahí',
      head: 'zona de caricias',
      chest: 'motor del ronroneo',
      belly: 'es una trampa: no tocar',
      paws: 'garras retráctiles (a veces)',
      tail: 'no tirar',
    },
  },
  en: {
    title: 'RAVENNA · BLACK CAT',
    sheet: 'SCALE 1:4 · REV. 7 OF 9',
    high: '46 cm',
    stamp: 'APPROVED',
    refused: 'REJECTED',
    notes: {
      earTorn: 'right ear: nick',
      eyeSpecks: 'right eye: 2 specks',
      whiskers: 'whiskers ×12',
      tail: 'tail: 30 cm',
    },
    asides: {
      ear: 'radar: turns 180°',
      earTorn: 'nicked radar: still works',
      eye: 'night vision',
      eyeSpecks: 'night vision, with 2 specks',
      nose: 'wet sensor',
      whiskers: 'they measure the gap',
      head: 'petting zone',
      chest: 'purr engine',
      belly: 'it is a trap: do not touch',
      paws: 'retractable claws (sometimes)',
      tail: 'do not pull',
    },
  },
};

/** Grows a shape outwards, to draw only its outline. */
const HULL_VERTEX = /* glsl */ `
  uniform float uGrow;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);

    seen.xyz += normalize(normalMatrix * normal) * uGrow;
    gl_Position = projectionMatrix * seen;
  }
`;
const HULL_FRAGMENT = /* glsl */ `
  uniform vec3 uInk;
  uniform float uAlpha;

  void main() {
    gl_FragColor = vec4(uInk * uAlpha, uAlpha);
  }
`;

interface Gridded {
  type: string;
  parameters: {
    widthSegments?: number;
    heightSegments?: number;
    segments?: number;
    points?: unknown[];
    tubularSegments?: number;
    radialSegments?: number;
    radius?: number;
    path?: Curve<Vector3>;
  };
}

/**
 * The lines a draughtsman would draw on a round shape: a few of the rings
 * around it and a few of the lines along it, not every one the model has.
 */
const linesOf = (mesh: Mesh): BufferGeometry | null => {
  const { type, parameters } = mesh.geometry as unknown as Gridded;
  const spots = mesh.geometry.getAttribute('position');
  // How the dots of each kind of shape are laid out, in rows of rows, and
  // which of those rows are worth a line.
  const grids: Record<string, [number, number, number, number]> = {
    SphereGeometry: [
      (parameters.heightSegments ?? 0) + 1,
      (parameters.widthSegments ?? 0) + 1,
      4,
      6,
    ],
    LatheGeometry: [
      (parameters.segments ?? 0) + 1,
      parameters.points?.length ?? 0,
      4,
      3,
    ],
    TubeGeometry: [
      (parameters.tubularSegments ?? 0) + 1,
      (parameters.radialSegments ?? 0) + 1,
      4,
      5,
    ],
  };

  if (!(type in grids)) {
    // Not a round shape: her ears. Their edges are their drawing.
    return new EdgesGeometry(mesh.geometry, 28);
  }

  const [outer, inner, everyOuter, everyInner] = grids[type];

  if (!outer || !inner || outer * inner > spots.count) {
    return null;
  }

  const ends: number[] = [];
  const add = (from: number, to: number) => {
    ends.push(
      spots.getX(from),
      spots.getY(from),
      spots.getZ(from),
      spots.getX(to),
      spots.getY(to),
      spots.getZ(to),
    );
  };

  for (let o = 0; o < outer; o += everyOuter) {
    for (let i = 0; i < inner - 1; i += 1) {
      add(o * inner + i, o * inner + i + 1);
    }
  }

  for (let i = 0; i < inner; i += everyInner) {
    for (let o = 0; o < outer - 1; o += 1) {
      add(o * inner + i, (o + 1) * inner + i);
    }
  }

  return new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(ends, 3),
  );
};

/** A whisker as the one line it is. */
const strandOf = (mesh: Mesh): BufferGeometry | null => {
  const { parameters } = mesh.geometry as unknown as Gridded;
  const points = parameters.path?.getPoints(14);

  if (!points) {
    return null;
  }

  const ends: number[] = [];

  for (let index = 0; index < points.length - 1; index += 1) {
    ends.push(...points[index].toArray(), ...points[index + 1].toArray());
  }

  return new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(ends, 3),
  );
};

/** An eye as it is drawn: the iris, the slit, and the specks of her right. */
const eyeOf = (specks: boolean): BufferGeometry => {
  const ends: number[] = [];
  const ring = (wide: number, high: number, x = 0, y = 0, steps = 28): void => {
    for (let step = 0; step < steps; step += 1) {
      const from = (step / steps) * Math.PI * 2;
      const to = ((step + 1) / steps) * Math.PI * 2;

      ends.push(
        x + Math.cos(from) * wide,
        y + Math.sin(from) * high,
        0.112,
        x + Math.cos(to) * wide,
        y + Math.sin(to) * high,
        0.112,
      );
    }
  };

  ring(0.15, 0.142);
  ring(0.03, 0.115);

  if (specks) {
    ring(0.02, 0.014, -0.085, -0.05, 8);
    ring(0.014, 0.01, -0.045, -0.1, 8);
  }

  return new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(ends, 3),
  );
};

/**
 * The small shapes of her muzzle: a thick outline around each would be all
 * that is seen of them, so they are drawn in thin lines only.
 */
const isSmall = (part: Part): boolean =>
  part.kind === 'fur' &&
  part.home === 'head' &&
  ((part.mesh.geometry as unknown as Gridded).parameters.radius ?? 1) <= 0.1;

/** What a part of her is called on the drawing. */
const subjectOf = (part: Part, spot: Vector3): Subject => {
  if (part.kind === 'eye' || part.kind === 'lid') {
    return spot.x < 0 ? 'eyeSpecks' : 'eye';
  }

  if (part.home === 'ear') {
    return spot.x < 0 ? 'earTorn' : 'ear';
  }

  if (part.kind === 'whisker') {
    return 'whiskers';
  }

  if (part.kind === 'leather') {
    return 'nose';
  }

  if (part.home === 'tail') {
    return 'tail';
  }

  if (part.home === 'head') {
    return 'head';
  }

  return spot.y < -1.1 ? 'paws' : 'chest';
};

/**
 * Ravenna as a technical drawing: her outline and the lines of her shapes
 * in the red of the site, with her marks noted. She is drawn in line by
 * line when she arrives. The pointer on a part of her lights it and says
 * what it is for; a pet stamps the drawing as approved, unless it was on
 * her paws, her tail or her belly.
 */
const blueprint: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes } = model;
  const scene = new Scene();
  const wires = new Scene();
  const ink = new Color(RED);
  const hull = new ShaderMaterial({
    uniforms: {
      uGrow: { value: 0.02 },
      uInk: { value: ink },
      uAlpha: { value: 1 },
    },
    vertexShader: HULL_VERTEX,
    fragmentShader: HULL_FRAGMENT,
    side: BackSide,
    transparent: true,
  });
  // What hides the lines behind her, and the inside of her outline: she is
  // drawn in nothing at all, and the page shows through.
  const fill = new MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    blending: NoBlending,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const line = new LineBasicMaterial({
    color: ink,
    transparent: true,
    opacity: 0.5,
  });
  const lit = new LineBasicMaterial({ color: 0xffe9ec });
  const amber = new LineBasicMaterial({ color: AMBER, depthTest: false });
  const drawings: { lines: LineSegments; part: Part; count: number }[] = [];
  const subjects = new Map<Mesh, Subject>();
  const ray = new Raycaster();
  const where = new Vector2();
  const spot = new Vector3();
  let arrivedAt = 0;
  let stampedAt = -Infinity;
  let approved = true;
  let hovered: Subject | null = null;

  cat.updateMatrixWorld(true);
  studio.parts.forEach((part) => {
    if (part.kind === 'shadow') {
      return;
    }

    const isEye = part.kind === 'eye';
    const shape =
      part.kind === 'whisker'
        ? strandOf(part.mesh)
        : isEye
          ? eyeOf(part.mesh.getWorldPosition(spot).x < 0)
          : part.kind === 'lid'
            ? null
            : linesOf(part.mesh);

    subjects.set(part.mesh, subjectOf(part, part.mesh.getWorldPosition(spot)));

    if (!shape) {
      return;
    }

    const lines = new LineSegments(shape, isEye ? amber : line);

    // Each drawing goes where its part is, without hanging from the model.
    lines.matrixAutoUpdate = false;
    lines.matrixWorldAutoUpdate = false;
    lines.frustumCulled = false;
    wires.add(lines);
    drawings.push({
      lines,
      part,
      count: shape.getAttribute('position').count,
    });
  });

  /** Where a spot of a part falls on the sheet. */
  const onSheet = (
    home: Mesh | typeof head,
    x: number,
    y: number,
    z: number,
  ) => {
    spot.set(x, y, z);
    home.localToWorld(spot).project(stage.camera);

    return {
      x: (spot.x * 0.5 + 0.5) * stage.width,
      y: (0.5 - spot.y * 0.5) * stage.height,
    };
  };
  /** What the pointer is on, as she sits now. */
  const pointed = (): Subject | null => {
    if (!pointer.inside) {
      return null;
    }

    where.set(pointer.x, pointer.y);
    ray.setFromCamera(where, stage.camera);

    const hit = ray.intersectObjects(
      studio.parts
        .filter((part) => part.kind !== 'shadow' && part.kind !== 'whisker')
        .map((part) => part.mesh),
      false,
    )[0];
    let found = hit ? (subjects.get(hit.object as Mesh) ?? null) : null;

    // Under her chest, her body is her belly.
    if (found === 'chest' && hit.point.y < -0.3) {
      found = 'belly';
    }

    // Her whiskers are too thin to point at: near them is enough.
    if (!found || found === 'head') {
      const left = onSheet(head, -0.75, -0.25, 0.55);
      const right = onSheet(head, 0.75, -0.25, 0.55);
      const near = Math.min(
        Math.hypot(pointer.left - left.x, pointer.top - left.y),
        Math.hypot(pointer.left - right.x, pointer.top - right.y),
      );

      if (near < 70 * stage.unit) {
        found = 'whiskers';
      }
    }

    return found;
  };
  /** A note, with the line that leads to what it is about. */
  const note = (
    text: string,
    from: { x: number; y: number },
    toX: number,
    toY: number,
    align: CanvasTextAlign,
    alpha: number,
    colour = RED,
  ) => {
    const u = stage.unit;
    const elbow = toX + (align === 'right' ? 8 : align === 'left' ? -8 : 0) * u;

    pen.globalAlpha = alpha;
    pen.strokeStyle = colour;
    pen.fillStyle = colour;
    pen.lineWidth = Math.max(1, 1.4 * u);
    pen.beginPath();
    pen.moveTo(from.x, from.y);
    pen.lineTo(elbow, toY);
    pen.stroke();
    pen.beginPath();
    pen.arc(from.x, from.y, 3.2 * u, 0, Math.PI * 2);
    pen.fill();
    pen.font = `500 ${Math.round(25 * u)}px ${MONO}`;
    pen.textAlign = align;
    pen.textBaseline = 'middle';
    pen.fillText(text, toX, toY);
    pen.globalAlpha = 1;
  };

  return {
    arrive: (now) => {
      arrivedAt = now;
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const drawn = Math.min(1, since / DRAWN_IN);
      const u = stage.unit;
      const words = WORDS[stage.locale];

      stage.begin();
      scene.add(cat);
      // She turns a little, as a model on a stand, and looks at the pointer.
      cat.rotation.y = -0.14 + Math.sin(time * 0.7) * 0.2;
      head.rotation.y = pointer.inside ? pointer.x * 0.3 : 0;
      head.rotation.x = pointer.inside ? -pointer.y * 0.12 - 0.05 : 0;
      tail.rotation.z = Math.sin(time * 1.5) * 0.1;
      eyes.forEach((eye) => {
        eye.scale.y = time % 4.4 < 0.13 ? 0.08 : 1;
      });
      cat.updateMatrixWorld(true);

      hovered = pointed();

      // Her outline first, then the page over what is behind, then lines.
      // On a small stage the outline is thicker, or it would not show.
      hull.uniforms.uGrow.value = stage.narrow ? 0.045 : 0.02;
      hull.uniforms.uAlpha.value = drawn;
      studio.wear((part) =>
        part.kind === 'shadow' || part.kind === 'whisker' || isSmall(part)
          ? null
          : hull,
      );
      renderer.render(scene, stage.camera);
      renderer.autoClear = false;
      studio.wear((part) =>
        part.kind === 'shadow' || part.kind === 'whisker' ? null : fill,
      );
      renderer.render(scene, stage.camera);
      drawings.forEach(({ lines, part, count }) => {
        const about = subjects.get(part.mesh);
        const isLit =
          hovered !== null &&
          (about === hovered || (hovered === 'belly' && about === 'chest'));

        lines.matrixWorld.copy(part.mesh.matrixWorld);
        lines.geometry.setDrawRange(0, Math.ceil((count * drawn) / 2) * 2);

        if (part.kind !== 'eye') {
          lines.material = isLit ? lit : line;
        }
      });
      renderer.render(wires, stage.camera);
      stage.show();

      if (stage.narrow) {
        // No room for small print: only her height.
        pen.globalAlpha = drawn;
      } else {
        const written = Math.max(0, Math.min(1, (since - DRAWN_IN * 0.6) * 3));
        const left = stage.width * 0.035;
        const right = stage.width * 0.965;
        const notes: [Subject, { x: number; y: number }, number, number][] = [
          [
            'earTorn',
            onSheet(head, -0.62, 0.86, 0),
            left,
            stage.height * 0.075,
          ],
          [
            'eyeSpecks',
            onSheet(head, -0.3, 0.1, 0.62),
            right,
            stage.height * 0.075,
          ],
          [
            'whiskers',
            onSheet(head, 1.02, -0.3, 0.5),
            right,
            stage.height * 0.4,
          ],
          ['tail', onSheet(tail, 0.9, 0.0, 0.2), right, stage.height * 0.895],
        ];

        notes.forEach(([subject, from, toX, toY]) => {
          const text = words.notes[subject];

          if (text) {
            note(
              text,
              from,
              toX,
              toY,
              toX === left ? 'left' : 'right',
              written * (hovered && hovered !== subject ? 0.45 : 1),
            );
          }
        });

        // Her height, measured at her side.
        const top = onSheet(head, 0, 1.05, 0);
        const foot = onSheet(cat, 0, -1.35, 0);
        const rule = stage.width * 0.07;

        pen.globalAlpha = written * 0.8;
        pen.strokeStyle = RED;
        pen.fillStyle = RED;
        pen.lineWidth = Math.max(1, 1.2 * u);
        pen.beginPath();
        pen.moveTo(rule, top.y);
        pen.lineTo(rule, foot.y);
        [top.y, foot.y].forEach((y) => {
          pen.moveTo(rule - 7 * u, y);
          pen.lineTo(rule + 7 * u, y);
        });
        pen.stroke();
        pen.save();
        pen.translate(rule - 16 * u, (top.y + foot.y) / 2 + 90 * u);
        pen.rotate(-Math.PI / 2);
        pen.font = `500 ${Math.round(23 * u)}px ${MONO}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillText(words.high, 0, 0);
        pen.restore();

        // The box at the foot of the sheet that says what the drawing is.
        const boxTop = stage.height * 0.925;
        const boxHigh = stage.height * 0.055;

        pen.globalAlpha = written * 0.9;
        pen.strokeRect(left, boxTop, right - left, boxHigh);
        pen.beginPath();
        pen.moveTo(left + (right - left) * 0.5, boxTop);
        pen.lineTo(left + (right - left) * 0.5, boxTop + boxHigh);
        pen.stroke();
        pen.font = `600 ${Math.round(22 * u)}px ${MONO}`;
        pen.textAlign = 'left';
        pen.textBaseline = 'middle';
        pen.fillText(words.title, left + 14 * u, boxTop + boxHigh / 2);
        pen.fillText(
          words.sheet,
          left + (right - left) * 0.5 + 14 * u,
          boxTop + boxHigh / 2,
        );
        pen.globalAlpha = 1;

        // What the part under the pointer is for.
        if (hovered) {
          const text = words.asides[hovered];

          pen.font = `600 ${Math.round(26 * u)}px ${MONO}`;

          const width = pen.measureText(text).width + 28 * u;
          const x = Math.max(
            left,
            Math.min(right - width, pointer.left + 18 * u),
          );
          const y = Math.max(40 * u, pointer.top - 40 * u);

          pen.fillStyle = '#0d0d0f';
          pen.strokeStyle = '#ffe9ec';
          pen.lineWidth = Math.max(1, 1.4 * u);
          pen.beginPath();
          pen.rect(x, y - 22 * u, width, 44 * u);
          pen.fill();
          pen.stroke();
          pen.fillStyle = '#ffe9ec';
          pen.textAlign = 'left';
          pen.fillText(text, x + 14 * u, y + 1 * u);
        }
      }

      // Petted, the drawing is stamped.
      const stamped = now - stampedAt;

      if (stamped < STAMP_MS) {
        const land = Math.min(1, stamped / 140);
        const fade = Math.min(1, (STAMP_MS - stamped) / 350);
        const word = approved ? words.stamp : words.refused;
        const stampInk = approved ? AMBER : RED;
        // As big as the stage has room for: the longer word is smaller.
        const size = Math.round(
          Math.min(
            (stage.narrow ? 150 : 78) * u,
            (stage.width * 0.8) / (word.length * 0.6 + 0.7),
          ),
        );

        pen.save();
        pen.translate(stage.width * 0.5, stage.height * 0.62);
        pen.rotate(-0.2);
        pen.scale(1.7 - land * 0.7, 1.7 - land * 0.7);
        pen.globalAlpha = land * fade * 0.92;
        pen.font = `800 ${size}px ${MONO}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';

        const wide = pen.measureText(word).width + size * 0.7;

        pen.strokeStyle = stampInk;
        pen.fillStyle = stampInk;
        pen.lineWidth = size * 0.1;
        pen.strokeRect(-wide / 2, -size * 0.8, wide, size * 1.6);
        pen.lineWidth = size * 0.035;
        pen.strokeRect(
          -wide / 2 + size * 0.14,
          -size * 0.66,
          wide - size * 0.28,
          size * 1.32,
        );
        pen.fillText(word, 0, size * 0.04);
        pen.restore();
      }

      pen.globalAlpha = 1;
    },
    pet: (now) => {
      const touched = pointed();

      stampedAt = now;
      approved = !touched || !NOT_THERE.includes(touched);
    },
    dispose: () => {
      scene.remove(cat);
      drawings.forEach(({ lines }) => lines.geometry.dispose());
      [hull, fill, line, lit, amber].forEach((material) => material.dispose());
    },
  };
};

export default blueprint;
