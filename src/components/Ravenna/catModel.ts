import {
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

/** The parts of the cat that move on their own. */
export interface CatModel {
  cat: Group;
  head: Group;
  tail: Group;
  /** Both eyes: closed for a moment when she blinks. */
  eyes: Group[];
  /** The slits of the eyes: they slide towards what she looks at. */
  pupils: Mesh[];
}

const FUR = 0x1d1a22;
const PINK = 0xe25a78;
const YELLOW = 0xf4c531;
const BROWN = 0x7a4318;

/**
 * An ear seen from the front, for one side of the head. The torn one has a
 * nick near its tip, on its outer edge.
 */
const earShape = (side: number, torn: boolean): Shape => {
  const ear = new Shape();
  // Drawn for the right of the picture, and mirrored for the left.
  const at = (x: number) => x * side;

  ear.moveTo(at(-0.27), 0);
  ear.lineTo(at(0.27), 0);

  if (torn) {
    ear.quadraticCurveTo(at(0.24), 0.26, at(0.15), 0.4);
    ear.lineTo(at(0.05), 0.36);
    ear.lineTo(at(0.08), 0.5);
    ear.lineTo(0, 0.58);
  } else {
    ear.quadraticCurveTo(at(0.22), 0.34, 0, 0.58);
  }

  ear.quadraticCurveTo(at(-0.22), 0.34, at(-0.27), 0);

  return ear;
};

const sphere = (
  radius: number,
  material: MeshStandardMaterial | MeshBasicMaterial,
  scale: [number, number, number] = [1, 1, 1],
): Mesh => {
  const mesh = new Mesh(new SphereGeometry(radius, 40, 28), material);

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
 * Ravenna out of plain shapes: a long-haired black cat with yellow eyes.
 * Hers alone: the nick in one ear and two brown specks in the eye under it.
 */
export const buildCat = (): CatModel => {
  const fur = new MeshStandardMaterial({ color: FUR, roughness: 0.86 });
  const pink = new MeshStandardMaterial({ color: PINK, roughness: 0.6 });
  const iris = new MeshStandardMaterial({
    color: YELLOW,
    roughness: 0.25,
    emissive: YELLOW,
    emissiveIntensity: 0.35,
  });
  const dark = new MeshStandardMaterial({ color: 0x08060a, roughness: 0.3 });
  const speck = new MeshStandardMaterial({ color: BROWN, roughness: 0.5 });
  const shine = new MeshBasicMaterial({ color: 0xffffff });
  const whisker = new MeshBasicMaterial({
    color: 0xd8d2df,
    transparent: true,
    opacity: 0.75,
  });

  const cat = new Group();
  const head = placed(new Group(), 0, 0.5, 0.05);
  const tail = placed(new Group(), 0.3, -1.12, -0.2);
  const eyes: Group[] = [];
  const pupils: Mesh[] = [];

  // Body, with the ruff of a long-haired cat under the chin.
  cat.add(placed(sphere(0.6, fur, [0.98, 1.22, 0.86]), 0, -0.58, 0));
  cat.add(placed(sphere(0.44, fur, [1.2, 0.62, 1]), 0, -0.02, 0.06));
  cat.add(placed(sphere(0.3, fur, [1, 1.1, 1]), -0.44, -0.98, 0.04));
  cat.add(placed(sphere(0.3, fur, [1, 1.1, 1]), 0.44, -0.98, 0.04));

  [-0.2, 0.2].forEach((x) => {
    const leg = new Mesh(new CapsuleGeometry(0.13, 0.5, 8, 16), fur);

    cat.add(placed(leg, x, -0.92, 0.36));
    cat.add(placed(sphere(0.15, fur, [1, 0.6, 1.25]), x, -1.24, 0.44));
  });

  // The tail goes round to her right and up, and sways from its base.
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.62, 0.06, 0.12),
    new Vector3(0.9, 0.52, 0.2),
    new Vector3(0.72, 1.02, 0.24),
    new Vector3(0.48, 1.2, 0.24),
  ]);

  tail.add(new Mesh(new TubeGeometry(curve, 40, 0.115, 16), fur));
  tail.add(placed(sphere(0.118, fur), 0.48, 1.2, 0.24));
  cat.add(tail);

  // Head.
  head.add(sphere(0.62, fur, [1.1, 0.92, 0.96]));
  head.add(placed(sphere(0.26, fur, [1.1, 0.8, 0.8]), -0.3, -0.24, 0.36));
  head.add(placed(sphere(0.26, fur, [1.1, 0.8, 0.8]), 0.3, -0.24, 0.36));

  // Her torn ear is her right one: the one on the left of the picture.
  [-1, 1].forEach((side) => {
    const torn = side === -1;
    const ear = placed(new Group(), side * 0.37, 0.36, -0.02);
    const outer = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.1,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 3,
      }),
      fur,
    );
    const inner = new Mesh(
      new ExtrudeGeometry(earShape(side, torn), {
        depth: 0.02,
        bevelEnabled: false,
      }),
      pink,
    );

    inner.scale.set(0.66, 0.66, 1);
    inner.position.set(0, 0.05, 0.12);
    ear.add(outer, inner);
    ear.rotation.set(-0.12, side * -0.25, side * -0.42);
    head.add(ear);
  });

  [-1, 1].forEach((side) => {
    const eye = placed(new Group(), side * 0.26, 0.04, 0.5);
    const pupil = placed(sphere(0.1, dark, [0.42, 1.25, 0.3]), 0, 0, 0.075);

    eye.add(sphere(0.175, iris, [0.9, 1, 0.45]));
    eye.add(pupil);
    eye.add(placed(sphere(0.03, shine), -0.05, 0.08, 0.09));

    // The specks are in her right eye, under the torn ear.
    if (side === -1) {
      eye.add(
        placed(sphere(0.026, speck, [1.2, 1, 0.5]), -0.085, -0.07, 0.062),
      );
      eye.add(placed(sphere(0.02, speck, [1.2, 1, 0.5]), -0.03, -0.125, 0.05));
    }

    eye.rotation.y = side * 0.22;
    head.add(eye);
    eyes.push(eye);
    pupils.push(pupil);
  });

  const nose = new Mesh(new ConeGeometry(0.055, 0.06, 3), pink);

  nose.rotation.set(Math.PI, Math.PI / 3, 0);
  head.add(placed(nose, 0, -0.14, 0.6));

  [-1, 1].forEach((side) => {
    [-0.14, 0, 0.14].forEach((lift, index) => {
      const hair = new Mesh(
        new CylinderGeometry(0.006, 0.002, 0.55, 6),
        whisker,
      );

      hair.rotation.set(0, 0, side * (Math.PI / 2 - lift));
      hair.position.set(side * 0.56, -0.2 + (index - 1) * 0.05, 0.42);
      head.add(hair);
    });
  });

  cat.add(head);

  return { cat, head, tail, eyes, pupils };
};
