import {
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  QuadraticBezierCurve3,
  Shape,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';

/** The parts of the cat that move on their own. */
export interface CatModel {
  cat: Group;
  head: Group;
  tail: Group;
  /** Each eye turns towards what she looks at, and closes when she blinks. */
  eyes: Group[];
  ears: Group[];
}

const FUR = 0x121016;
const PINK = 0xe4587a;

/**
 * An ear seen from the front, for one side of the head. The torn one has a
 * nick near its tip, on its outer edge.
 */
const earShape = (side: number, torn: boolean): Shape => {
  const ear = new Shape();
  // Drawn for the right of the picture, and mirrored for the left.
  const at = (x: number) => x * side;

  ear.moveTo(at(-0.36), 0);
  ear.lineTo(at(0.36), 0);

  if (torn) {
    ear.quadraticCurveTo(at(0.36), 0.36, at(0.22), 0.56);
    ear.lineTo(at(0.09), 0.5);
    ear.lineTo(at(0.14), 0.68);
    ear.lineTo(at(0.04), 0.8);
  } else {
    ear.quadraticCurveTo(at(0.34), 0.5, at(0.04), 0.8);
  }

  ear.quadraticCurveTo(at(-0.26), 0.44, at(-0.36), 0);

  return ear;
};

/**
 * The picture of an eye, for the front of a ball: amber that turns yellow
 * towards the bottom, a wide slit and two glints, as in the drawing. Her
 * right eye also has its two brown specks.
 */
const eyeTexture = (specks: boolean): CanvasTexture => {
  const canvas = document.createElement('canvas');

  canvas.width = 512;
  canvas.height = 256;

  const pen = canvas.getContext('2d');

  if (pen) {
    // The front of the ball is the left half of the picture, around (128, 128).
    const iris = pen.createLinearGradient(0, 30, 0, 226);

    iris.addColorStop(0, '#c9741a');
    iris.addColorStop(0.45, '#f0b21f');
    iris.addColorStop(1, '#ffe24a');
    pen.fillStyle = '#0a070c';
    pen.fillRect(0, 0, 512, 256);
    pen.fillStyle = iris;
    pen.beginPath();
    pen.arc(128, 128, 98, 0, Math.PI * 2);
    pen.fill();

    const slit = pen.createRadialGradient(128, 118, 4, 128, 118, 70);

    slit.addColorStop(0, '#060308');
    slit.addColorStop(0.7, '#1a080a');
    slit.addColorStop(1, 'rgba(60, 18, 10, 0)');
    pen.fillStyle = slit;
    pen.beginPath();
    pen.ellipse(128, 118, 40, 72, 0, 0, Math.PI * 2);
    pen.fill();

    if (specks) {
      pen.fillStyle = '#6d3c16';
      pen.beginPath();
      pen.ellipse(74, 168, 12, 9, 0.4, 0, Math.PI * 2);
      pen.ellipse(98, 192, 8, 6, -0.3, 0, Math.PI * 2);
      pen.fill();
    }

    pen.fillStyle = 'rgba(255, 255, 255, 0.92)';
    pen.beginPath();
    pen.ellipse(96, 78, 20, 15, -0.5, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = 'rgba(255, 255, 255, 0.55)';
    pen.beginPath();
    pen.arc(158, 168, 8, 0, Math.PI * 2);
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

    fade.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  }

  return new CanvasTexture(canvas);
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
 * Ravenna in three dimensions, after the drawing: a big head on a small
 * sitting body, huge amber eyes, pink inside the ears and long fur, with a
 * ruff under the chin and tufts on the cheeks. Hers alone, on her right
 * (the left of the picture): the nick in the ear and two brown specks in
 * the eye under it.
 */
export const buildCat = (): CatModel => {
  // The sheen is what makes fur of it: a soft glow where the light grazes.
  const fur = new MeshPhysicalMaterial({
    color: FUR,
    roughness: 0.78,
    sheen: 0.75,
    sheenRoughness: 0.55,
    sheenColor: 0x5d557c,
  });
  const pink = new MeshPhysicalMaterial({
    color: PINK,
    roughness: 0.55,
    sheen: 0.6,
    sheenColor: 0xffb3c6,
  });
  const lid = new MeshPhysicalMaterial({ color: 0x050307, roughness: 0.5 });
  const line = new MeshBasicMaterial({ color: 0x4b4456 });
  const whisker = new MeshBasicMaterial({
    color: 0xe9e4f0,
    transparent: true,
    opacity: 0.6,
  });

  const cat = new Group();
  const head = placed(new Group(), 0, 0.62, 0.06);
  const tail = placed(new Group(), 0.2, -1.2, -0.28);
  const eyes: Group[] = [];
  const ears: Group[] = [];

  // Her body: a pear turned on itself, narrow at the neck.
  const outline = new SplineCurve([
    new Vector2(0, -1.34),
    new Vector2(0.44, -1.32),
    new Vector2(0.6, -1.12),
    new Vector2(0.6, -0.82),
    new Vector2(0.5, -0.5),
    new Vector2(0.38, -0.22),
    new Vector2(0.3, 0.02),
    new Vector2(0.24, 0.2),
  ]);
  const body = new Mesh(new LatheGeometry(outline.getPoints(28), 48), fur);

  body.scale.z = 0.9;
  cat.add(body);

  [-1, 1].forEach((side) => {
    // Haunch, hind paw, front leg and front paw.
    cat.add(placed(ball(0.34, fur, [0.92, 1.05, 1.15]), side * 0.42, -1.0, 0));
    cat.add(placed(ball(0.15, fur, [1, 0.55, 1.4]), side * 0.56, -1.28, 0.24));
    // The front legs come out of the chest and lean forward to the floor.
    const leg = placed(
      new Mesh(new CapsuleGeometry(0.12, 0.92, 8, 20), fur),
      side * 0.17,
      -0.78,
      0.47,
    );

    leg.rotation.x = 0.07;
    cat.add(leg);
    cat.add(
      placed(ball(0.155, fur, [1.05, 0.6, 1.3]), side * 0.17, -1.27, 0.58),
    );
  });

  // The ruff: a ring of tufts under the chin, longer on the chest.
  for (let step = 0; step < 16; step += 1) {
    const turn = (step / 16) * Math.PI * 2;
    const front = Math.max(0, Math.cos(turn));
    const tuft = new Mesh(new ConeGeometry(0.17, 0.3 + front * 0.14, 14), fur);

    tuft.position.set(
      Math.sin(turn) * 0.3,
      -0.02 - front * 0.08,
      Math.cos(turn) * 0.27,
    );
    tuft.rotation.set(Math.PI - Math.cos(turn) * 0.5, 0, Math.sin(turn) * 0.55);
    cat.add(tuft);
  }

  // Her tail goes round to the right of the picture and up, thick and soft.
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.66, -0.03, 0.1),
    new Vector3(1.04, 0.32, 0.26),
    new Vector3(1.06, 0.84, 0.34),
    new Vector3(0.82, 1.24, 0.36),
    new Vector3(0.62, 1.34, 0.36),
  ]);

  tail.add(new Mesh(new TubeGeometry(curve, 48, 0.15, 20), fur));
  tail.add(placed(ball(0.165, fur), 0.62, 1.34, 0.36));
  cat.add(tail);

  // Head, with a muzzle of two bumps and tufts on each cheek.
  head.add(ball(0.78, fur, [1.08, 0.9, 0.95]));
  head.add(placed(ball(0.17, fur, [1.05, 0.8, 0.7]), -0.11, -0.3, 0.63));
  head.add(placed(ball(0.17, fur, [1.05, 0.8, 0.7]), 0.11, -0.3, 0.63));

  [-1, 1].forEach((side) => {
    [-0.34, 0, 0.3].forEach((lift, index) => {
      const tuft = new Mesh(
        new ConeGeometry(0.13, 0.34 - index * 0.03, 12),
        fur,
      );

      tuft.position.set(side * 0.74, -0.2 + lift * 0.4, 0.1 - index * 0.05);
      tuft.rotation.z = side * (-Math.PI / 2 - 0.35 + lift);
      head.add(tuft);
    });
  });

  [-1, 1].forEach((side) => {
    const torn = side === -1;
    const ear = placed(new Group(), side * 0.5, 0.36, -0.04);
    const outer = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.045,
        bevelThickness: 0.045,
        bevelSegments: 5,
        curveSegments: 24,
      }),
      fur,
    );
    const inner = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.02,
        bevelEnabled: false,
        curveSegments: 24,
      }),
      pink,
    );

    inner.scale.set(0.7, 0.7, 1);
    inner.position.set(side * 0.01, 0.06, 0.165);
    ear.add(outer, inner);
    ear.rotation.set(-0.14, side * -0.3, side * -0.36);
    head.add(ear);
    ears.push(ear);
  });

  [-1, 1].forEach((side) => {
    const eye = placed(new Group(), side * 0.34, 0.02, 0.56);
    const picture = eyeTexture(side === -1);
    const glass = new MeshPhysicalMaterial({
      map: picture,
      emissive: 0xffffff,
      emissiveMap: picture,
      emissiveIntensity: 0.5,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const iris = ball(0.27, glass, [0.94, 1.08, 0.55]);

    eye.add(iris);
    eye.rotation.y = side * 0.24;
    head.add(placed(ball(0.3, lid, [0.97, 1.1, 0.4]), side * 0.34, 0.03, 0.52));
    head.add(eye);
    eyes.push(eye);
  });

  head.add(placed(ball(0.06, pink, [1.1, 0.7, 0.7]), 0, -0.2, 0.76));

  // Her mouth: two small arcs under the nose.
  [-1, 1].forEach((side) => {
    const smile = new Mesh(
      new TorusGeometry(0.075, 0.011, 8, 20, Math.PI),
      line,
    );

    smile.rotation.z = Math.PI;
    head.add(placed(smile, side * 0.075, -0.27, 0.75));
  });

  [-1, 1].forEach((side) => {
    [0.16, 0.02, -0.14].forEach((rise) => {
      const path = new QuadraticBezierCurve3(
        new Vector3(side * 0.22, -0.28, 0.7),
        new Vector3(side * 0.7, -0.22 + rise * 0.6, 0.72),
        new Vector3(side * 1.12, -0.3 + rise, 0.5),
      );

      head.add(new Mesh(new TubeGeometry(path, 20, 0.006, 6), whisker));
    });
  });

  cat.add(head);

  const shadow = new Mesh(
    new CircleGeometry(1.25, 40),
    new MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );

  shadow.rotation.x = -Math.PI / 2;
  cat.add(placed(shadow, 0.12, -1.35, 0.1));

  return { cat, head, tail, eyes, ears };
};
