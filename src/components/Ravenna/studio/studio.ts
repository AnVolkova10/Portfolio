import {
  InstancedMesh,
  NoToneMapping,
  WebGLRenderer,
  type Group,
  type Material,
  type Mesh,
} from 'three';
import { kindOf, meshesOf, type PartKind } from '../bareCat';
import { buildCat, type CatModel, type FurPart } from '../catModel';

/** How much of a hair's length its tip hangs by its own weight. */
export const WEIGHT = -0.16;
export const FUR_PARTS: FurPart[] = ['body', 'head', 'tail'];

/** Where on her a part is. */
export type PartHome = 'body' | 'head' | 'ear' | 'tail';

/** A solid part of her: not a hair. */
export interface Part {
  mesh: Mesh;
  /** What it is made of; her eyelids are told apart from her fur. */
  kind: PartKind | 'lid';
  home: PartHome;
  /** What it wears when no look dresses it. */
  own: Material | Material[];
}

/**
 * What every look made from her 3D model shares: one drawing surface that
 * is never on the page (each look copies its picture from it), and one
 * model of her. A device gives a page only a few of these surfaces, so the
 * looks do not ask for one each.
 */
export interface Studio {
  renderer: WebGLRenderer;
  model: CatModel;
  parts: Part[];
  /** Whether a small screen is being drawn for: less of everything. */
  narrow: boolean;
  /** Whether her fur has finished growing. */
  furry: () => boolean;
  /** Puts her back as she sits, with nothing moved by the look before. */
  rest: () => void;
  /**
   * Dresses her for a look. Each part wears what `pick` gives it: nothing
   * given, its own; `null`, and it is not drawn. Her fur shows if asked.
   */
  wear: (
    pick?: ((part: Part) => Material | null | undefined) | null,
    fur?: boolean,
  ) => void;
}

let studio: Studio | null = null;
let users = 0;
let close: () => void = () => undefined;

const homeOf = (mesh: Mesh, model: CatModel): PartHome => {
  for (let up = mesh.parent; up; up = up.parent) {
    if (model.ears.includes(up as Group)) {
      return 'ear';
    }

    if (up === model.head) {
      return 'head';
    }

    if (up === model.tail) {
      return 'tail';
    }
  }

  return 'body';
};

const build = (): Studio | null => {
  let renderer: WebGLRenderer;

  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    // No 3D on this device: the looks that need it are left out.
    return null;
  }

  const narrow = window.matchMedia('(max-width: 860px)').matches;
  // A small screen shows her small: a third of the fur is enough there.
  const model = buildCat(narrow ? 0.32 : 1);
  const { cat, head, tail, eyes, ears, fur, grow } = model;
  const parts: Part[] = meshesOf(cat).map((mesh) => {
    const colour = (
      mesh.material as { color?: { getHex: () => number } }
    ).color?.getHex();
    const kind = kindOf(mesh);

    return {
      mesh,
      kind: kind === 'fur' && colour === 0x060508 ? 'lid' : kind,
      home: homeOf(mesh, model),
      own: mesh.material,
    };
  });
  const fleeces: InstancedMesh[] = [];
  let growing = 0;
  let grown = false;

  const rest = () => {
    cat.position.set(0, 0, 0);
    cat.rotation.set(0, -0.14, 0);
    cat.scale.set(1, 1, 1);
    head.rotation.set(0, 0, 0);
    tail.rotation.set(0, 0, 0);
    eyes.forEach((eye, index) => {
      eye.rotation.set(0, (index === 0 ? -1 : 1) * 0.26, 0);
      eye.scale.set(1, 1, 1);
    });
    ears.forEach((ear, index) => {
      const side = index === 0 ? -1 : 1;

      ear.rotation.set(-0.16, side * -0.32, side * -0.4);
    });
    FUR_PARTS.forEach((part) => fur[part].push.set(0, WEIGHT, 0));
    model.grown.value = 1;
  };
  const wear: Studio['wear'] = (pick, showFur = false) => {
    parts.forEach((part) => {
      const given = pick?.(part);

      part.mesh.visible = given !== null;
      part.mesh.material = given ?? part.own;
    });
    fleeces.forEach((fleece) => {
      fleece.visible = showFur;
    });
  };
  // Her fur grows a part at a time, between two frames of the page.
  const growNext = () => {
    const next = grow.shift();

    if (!next) {
      grown = true;

      return;
    }

    next();
    cat.traverse((part) => {
      if (part instanceof InstancedMesh && !fleeces.includes(part)) {
        part.visible = false;
        fleeces.push(part);
      }
    });
    growing = window.setTimeout(growNext, 0);
  };

  renderer.toneMapping = NoToneMapping;
  rest();
  cat.updateMatrixWorld(true);
  growing = window.setTimeout(growNext, 0);

  close = () => {
    window.clearTimeout(growing);
    cat.traverse((part) => {
      const mesh = part as Partial<Mesh>;

      mesh.geometry?.dispose();
    });
    parts.forEach(({ own }) =>
      [own].flat().forEach((material) => material.dispose()),
    );
    renderer.dispose();
    // The surface is given back at once, not when the page gets around to it.
    renderer.forceContextLoss();
  };

  return {
    renderer,
    model,
    parts,
    narrow,
    furry: () => grown,
    rest,
    wear,
  };
};

/** Takes the studio, building it for the first to ask. None without 3D. */
export const openStudio = (): Studio | null => {
  studio ??= build();

  if (studio) {
    users += 1;
  }

  return studio;
};

/** Gives the studio back: it is taken down when nobody has it. */
export const closeStudio = (): void => {
  users = Math.max(0, users - 1);

  if (!users && studio) {
    close();
    studio = null;
  }
};
