import type { LookMaker } from './stage';

/** Her looks drawn in the studio, from her 3D model. */
export const STUDIO_LOOKS = [
  'solid',
  'blueprint',
  'voxel',
  'facet',
  'chrome',
  'vision',
  'hologram',
  'thermal',
  'waves',
  'noir',
  'torch',
  'halftone',
  'card',
] as const;

export type StudioLook = (typeof STUDIO_LOOKS)[number];

/** Each look is fetched when its turn is coming, not before. */
export const loadLook: Record<
  StudioLook,
  () => Promise<{ default: LookMaker }>
> = {
  solid: () => import('./looks/solid'),
  blueprint: () => import('./looks/blueprint'),
  voxel: () => import('./looks/voxel'),
  facet: () => import('./looks/facet'),
  chrome: () => import('./looks/chrome'),
  vision: () => import('./looks/vision'),
  hologram: () => import('./looks/hologram'),
  thermal: () => import('./looks/thermal'),
  waves: () => import('./looks/waves'),
  noir: () => import('./looks/noir'),
  torch: () => import('./looks/torch'),
  halftone: () => import('./looks/halftone'),
  card: () => import('./looks/card'),
};
