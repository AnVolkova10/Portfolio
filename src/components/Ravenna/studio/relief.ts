import {
  NoBlending,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { Stage } from './stage';
import type { Part } from './studio';

/**
 * What a dot of her small picture is of, as written in its fourth number:
 * nothing of her, her fur, the amber of an eye, its slit, or pink skin.
 */
export const KIND = { none: 0, pink: 100, slit: 150, eye: 200, fur: 255 };

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vSeen;
  varying vec3 vLocal;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);

    vNormal = normalMatrix * normal;
    vSeen = seen.xyz;
    vLocal = position;
    gl_Position = projectionMatrix * seen;
  }
`;
const FRAGMENT = /* glsl */ `
  uniform float uKind;
  uniform vec3 uKey;
  varying vec3 vNormal;
  varying vec3 vSeen;
  varying vec3 vLocal;

  void main() {
    vec3 facing = normalize(vNormal);
    float key = max(dot(facing, uKey), 0.0);
    float rim = pow(1.0 - max(dot(facing, normalize(-vSeen)), 0.0), 2.0);
    float near = clamp(1.0 - (-vSeen.z - 7.2) / 2.2, 0.0, 1.0);
    float kind = uKind;

    // The slit of an eye, down the middle of its front.
    if (uKind > 0.7 && uKind < 0.9 && abs(vLocal.x) < 0.032 && vLocal.z > 0.0) {
      kind = ${(KIND.slit / 255).toFixed(4)};
    }

    gl_FragColor = vec4(key, rim, near, kind);
  }
`;

/**
 * A small picture of her that is read, not shown: for each dot, how much
 * light falls on it from the front, how much it is on her edge, how near
 * it is, and what it is of. The looks drawn with the pen are made from it.
 */
export interface Relief {
  columns: number;
  rows: number;
  /**
   * Four numbers a dot, from 0 to 255: light, edge, nearness and kind.
   * The rows come from the bottom of the picture up.
   */
  pixels: Uint8Array;
  /** Takes her picture as she is posed now. To call after `stage.begin`. */
  take: () => void;
  dispose: () => void;
}

export const openRelief = (
  stage: Stage,
  columns: number,
  rows: number,
): Relief => {
  const { studio } = stage;
  const { renderer, model } = studio;
  const target = new WebGLRenderTarget(columns, rows);
  const pixels = new Uint8Array(columns * rows * 4);
  const scene = new Scene();
  const key = new Vector3(-0.45, 0.5, 0.74).normalize();
  const paint = (kind: number) =>
    new ShaderMaterial({
      uniforms: { uKind: { value: kind / 255 }, uKey: { value: key } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      // The four numbers are kept as written: none of them is a colour.
      blending: NoBlending,
    });
  const fur = paint(KIND.fur);
  const eye = paint(KIND.eye);
  const pink = paint(KIND.pink);
  const dress = (part: Part) => {
    if (part.kind === 'shadow' || part.kind === 'whisker') {
      return null;
    }

    if (part.kind === 'eye') {
      return eye;
    }

    return part.kind === 'pink' || part.kind === 'leather' ? pink : fur;
  };

  return {
    columns,
    rows,
    pixels,
    take: () => {
      studio.wear(dress);
      scene.add(model.cat);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, stage.camera);
      renderer.readRenderTargetPixels(target, 0, 0, columns, rows, pixels);
      renderer.setRenderTarget(null);
    },
    dispose: () => {
      scene.remove(model.cat);
      [fur, eye, pink].forEach((material) => material.dispose());
      target.dispose();
    },
  };
};
