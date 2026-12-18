import {
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  type Material,
  type Object3D,
} from 'three';
import { buildCat, type CatModel } from './catModel';

/** What a part of the bare cat is, for the looks that draw her their way. */
export type PartKind =
  'fur' | 'eye' | 'pink' | 'leather' | 'whisker' | 'shadow';

/** Ravenna's 3D model with no fur grown on it: the shapes under it. */
export const bareCat = (): CatModel => buildCat(0);

/** The same camera as her 3D look, for a stage of this shape. */
export const catCamera = (aspect: number): PerspectiveCamera => {
  const camera = new PerspectiveCamera(26, aspect, 0.1, 50);

  camera.position.set(0.16, 0.42, 8.4);
  camera.lookAt(0.16, 0.16, 0);

  return camera;
};

const hasMap = (material: Material): boolean =>
  'map' in material && Boolean((material as MeshBasicMaterial).map);

/** Tells the parts of the model apart by what they are made of. */
export const kindOf = (mesh: Mesh): PartKind => {
  const material = mesh.material as Material & {
    color?: { getHex: () => number };
    clearcoat?: number;
  };
  const colour = material.color?.getHex();

  if (material instanceof MeshBasicMaterial) {
    return hasMap(material) ? 'shadow' : 'whisker';
  }

  if (hasMap(material)) {
    return 'eye';
  }

  if (colour === 0xd9607c) {
    return 'pink';
  }

  return material.clearcoat ? 'leather' : 'fur';
};

/** Every solid part of the model. */
export const meshesOf = (root: Object3D): Mesh[] => {
  const found: Mesh[] = [];

  root.traverse((part) => {
    if (part instanceof Mesh) {
      found.push(part);
    }
  });

  return found;
};
