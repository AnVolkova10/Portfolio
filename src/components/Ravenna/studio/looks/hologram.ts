import {
  AddEquation,
  CircleGeometry,
  CustomBlending,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  Scene,
  ShaderMaterial,
  Vector3,
  type MeshPhysicalMaterial,
  type Texture,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';
import type { Part } from '../studio';

const MONO = "'JetBrains Mono Variable', Consolas, monospace";
/** How long she takes to be projected, from the floor up, in seconds. */
const PROJECTED = 0.8;
/** From her feet to over her ears, in the measures of her model. */
const FLOOR = -1.42;
const TOP = 1.75;
/** A pet, in milliseconds: the signal breaks, folds, is gone, comes back. */
const BREAK = 240;
const FOLD = 150;
const GONE = 170;

const WORDS: Record<Locale, { lost: string }> = {
  es: { lost: 'SIN SEÑAL' },
  en: { lost: 'NO SIGNAL' },
};

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying vec2 vUv;
  varying float vHigh;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);

    vNormal = normalMatrix * normal;
    vToEye = -seen.xyz;
    vUv = uv;
    vHigh = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * seen;
  }
`;
// Light with nothing behind it: bright where her shape turns away, crossed
// by fine lines that travel up, and cut off above where the beam has got to.
const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uEye;
  uniform float uTime;
  uniform float uReach;
  uniform float uPower;
  uniform float uLines;
  uniform float uBody;
  uniform vec3 uTint;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying vec2 vUv;
  varying float vHigh;

  void main() {
    if (vHigh > uReach) {
      discard;
    }

    vec3 normal = normalize(vNormal);
    float facing = abs(dot(normal, normalize(vToEye)));
    float rim = pow(1.0 - facing, 2.0);
    float lines = 0.58 + 0.42 * sin(gl_FragCoord.y * uLines - uTime * 9.0);
    // A brighter band goes up her now and then, and the edge of the beam.
    float band = exp(-pow((vHigh - (mod(uTime * 1.5, 5.2) - 1.8)) / 0.13, 2.0));
    float edge = smoothstep(0.14, 0.0, uReach - vHigh);
    // Pink on her right, as the light of the site falls on her.
    vec3 pink = vec3(1.0, 0.36, 0.64);
    float turned = pow(1.0 - facing, 1.1) * smoothstep(0.3, -0.6, normal.x);
    vec3 colour = mix(uTint, pink, clamp(turned * 1.5, 0.0, 1.0));
    float glow = uBody + rim * 1.3 + band * 0.45;

    if (uEye > 0.5) {
      // Her eyes keep their amber, and their slit stays dark.
      vec3 iris = texture2D(uMap, vUv).rgb;
      float light = dot(iris, vec3(0.3, 0.6, 0.1));

      colour = mix(uTint * 0.5, vec3(1.0, 0.8, 0.26), smoothstep(0.02, 0.3, light));
      glow = 0.12 + smoothstep(0.02, 0.3, light) * 0.95;
    }

    glow = (glow * lines + edge * 1.3) * uPower;
    gl_FragColor = vec4(colour * glow + vec3(edge * 0.5 * uPower), glow);
  }
`;

const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vToEye;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);

    vUv = uv;
    vNormal = normalMatrix * normal;
    vToEye = -seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;
// The plate she is projected from: rings of light on the floor.
const PLATE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;

  void main() {
    vec2 spot = (vUv - 0.5) * 2.0;
    float far = length(spot);
    float turn = atan(spot.y, spot.x) / 6.2832;
    float outer = smoothstep(0.035, 0.0, abs(far - 0.94));
    float dashes = smoothstep(0.03, 0.0, abs(far - 0.76)) *
      step(0.5, fract(turn * 18.0 + uTime * 0.25));
    float inner = smoothstep(0.025, 0.0, abs(far - 0.5)) * 0.6;
    float pulse = smoothstep(0.05, 0.0, abs(far - fract(uTime * 0.6))) * 0.5 *
      (1.0 - far);
    float pool = (1.0 - smoothstep(0.0, 0.95, far)) * 0.22;
    float glow = (outer + dashes + inner + pulse + pool) * step(far, 1.0) * uPower;

    gl_FragColor = vec4(vec3(0.36, 0.95, 1.0) * glow, glow);
  }
`;
// The beam over the plate: faint, in rays, thinning out as it goes up.
const BEAM_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vToEye;

  void main() {
    float thick = pow(abs(dot(normalize(vNormal), normalize(vToEye))), 1.4);
    float rays = 0.55 + 0.45 * sin(vUv.x * 150.0 + sin(uTime * 0.7) * 2.0);
    float up = pow(1.0 - vUv.y, 1.7);
    float glow = thick * rays * up * 0.13 * uPower;

    gl_FragColor = vec4(vec3(0.36, 0.95, 1.0) * glow, glow);
  }
`;

const clamp = (value: number, low = 0, high = 1): number =>
  Math.max(low, Math.min(high, value));

/** Light added to what is behind it, and nothing taken away. */
const LIGHT = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
} as const;

/**
 * Ravenna as a hologram: a projection in cyan and pink, crossed by lines,
 * over the plate that throws her. She is projected from the floor up when
 * she arrives. The height of the pointer tears the signal at that line; a
 * pet loses it altogether, and she is projected again.
 */
const hologram: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears } = model;
  const scene = new Scene();
  const stand = new Scene();
  const shared = {
    uTime: { value: 0 },
    uReach: { value: FLOOR },
    uPower: { value: 1 },
    uLines: { value: 1 },
  };
  const lightOf = (
    tint: [number, number, number],
    body: number,
    map: Texture | null = null,
  ) =>
    new ShaderMaterial({
      uniforms: {
        ...shared,
        uTint: { value: new Vector3(...tint) },
        uBody: { value: body },
        uMap: { value: map },
        uEye: { value: map ? 1 : 0 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      ...LIGHT,
    });
  const cyan = lightOf([0.3, 0.92, 1], 0.25);
  const rose = lightOf([1, 0.5, 0.75], 0.8);
  const bright = lightOf([0.75, 1, 1], 0.7);
  const strand = new MeshBasicMaterial({ color: 0x4fb4c2, ...LIGHT });
  // Her eyes are lit through the picture they already wear.
  const irises = new Map<Part, ShaderMaterial>();

  studio.parts.forEach((part) => {
    if (part.kind === 'eye') {
      irises.set(
        part,
        lightOf([0.3, 0.92, 1], 0, (part.own as MeshPhysicalMaterial).map),
      );
    }
  });

  // Drawn first and unseen: it keeps what is behind her from shining
  // through what is in front.
  const front = new MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const plate = new Mesh(
    new CircleGeometry(1.3, 64),
    new ShaderMaterial({
      uniforms: { uTime: shared.uTime, uPower: { value: 1 } },
      vertexShader: FLAT_VERTEX,
      fragmentShader: PLATE_FRAGMENT,
      side: DoubleSide,
      depthTest: false,
      ...LIGHT,
    }),
  );
  const beam = new Mesh(
    new CylinderGeometry(1.42, 1.02, TOP - FLOOR, 64, 1, true),
    new ShaderMaterial({
      uniforms: { uTime: shared.uTime, uPower: { value: 1 } },
      vertexShader: FLAT_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      side: DoubleSide,
      depthTest: false,
      ...LIGHT,
    }),
  );
  // A small copy of the picture, laid back over it large: her glow.
  const haze = document.createElement('canvas');
  const mist = haze.getContext('2d');
  const pose = { headX: 0, headY: 0 };
  let arrivedAt = 0;
  let pettedAt = -Infinity;
  let tornAt = { top: 0, strength: 0 };

  plate.rotation.x = -Math.PI / 2;
  plate.position.set(0.16, FLOOR, 0.1);
  beam.position.set(0.16, (FLOOR + TOP) / 2, 0.1);
  stand.add(plate, beam);

  /** Copies the picture to the sheet, slipped sideways around a line. */
  const torn = (top: number, strength: number, time: number): void => {
    const picture = renderer.domElement;
    const { width, height } = stage;
    const u = stage.unit * (stage.narrow ? 1.6 : 1);
    const reach = Math.round(95 * u);
    const band = Math.max(2, Math.round(3.5 * u));
    const from = Math.max(0, Math.round(top - reach));
    const to = Math.min(height, Math.round(top + reach));

    if (strength < 0.02 || to <= from) {
      pen.drawImage(picture, 0, 0);

      return;
    }

    if (from > 0) {
      pen.drawImage(picture, 0, 0, width, from, 0, 0, width, from);
    }

    for (let row = from; row < to; row += band) {
      const high = Math.min(band, to - row);
      const off = (row + high / 2 - top) / (reach * 0.42);
      // Most at the line, the other way a little further off, then none.
      const slip =
        Math.exp(-off * off) *
        Math.cos(off * 1.5) *
        (0.75 + 0.25 * Math.sin(time * 37 + row * 0.9)) *
        92 *
        u *
        strength;

      pen.drawImage(picture, 0, row, width, high, slip, row, width, high);
    }

    if (to < height) {
      pen.drawImage(
        picture,
        0,
        to,
        width,
        height - to,
        0,
        to,
        width,
        height - to,
      );
    }

    // The line itself, as interference shows on a screen.
    const glare = pen.createLinearGradient(0, 0, width, 0);

    glare.addColorStop(0.08, 'rgba(120, 240, 255, 0)');
    glare.addColorStop(0.5, `rgba(170, 248, 255, ${0.55 * strength})`);
    glare.addColorStop(0.92, 'rgba(120, 240, 255, 0)');
    pen.globalCompositeOperation = 'lighter';
    pen.fillStyle = glare;
    pen.fillRect(0, top - Math.max(1, 1.2 * u), width, Math.max(2, 2.4 * u));
    pen.globalCompositeOperation = 'source-over';
  };

  return {
    arrive: (now) => {
      arrivedAt = now;
      pettedAt = -Infinity;
    },
    draw: (now) => {
      const time = now / 1000;
      const petted = now - pettedAt;
      // After a pet she is thrown again, once the signal is back.
      const since =
        petted < BREAK + FOLD
          ? 9
          : petted < BREAK + FOLD + GONE
            ? 0
            : (now - Math.max(arrivedAt, pettedAt + BREAK + FOLD + GONE)) /
              1000;
      const thrown = 1 - (1 - clamp(since / PROJECTED)) ** 1.8;
      // The light is never quite steady, and drops for an instant at times.
      const steady =
        0.9 +
        0.1 * Math.sin(time * 47) * Math.sin(time * 13.1) -
        (Math.sin(time * 3.7) > 0.985 ? 0.4 : 0);

      stage.begin();
      scene.add(cat);
      // She turns a little on her plate, and looks towards the pointer.
      pose.headY +=
        ((pointer.inside ? pointer.x * 0.35 : 0) - pose.headY) * 0.08;
      pose.headX +=
        ((pointer.inside ? -pointer.y * 0.14 : 0) - pose.headX) * 0.08;
      cat.rotation.y = -0.14 + Math.sin(time * 0.55) * 0.34;
      head.rotation.set(pose.headX, pose.headY, 0);
      tail.rotation.z = Math.sin(time * 1.5) * 0.11;
      ears[1].rotation.z = -0.4 - Math.max(0, Math.sin(time * 1.9) - 0.95) * 4;
      eyes.forEach((eye) => {
        eye.scale.y = time % 4.6 < 0.13 ? 0.08 : 1;
      });

      shared.uTime.value = time;
      shared.uReach.value = FLOOR + (TOP - FLOOR) * thrown;
      shared.uPower.value = steady;
      // Lines a few dots apart, whatever the size of the stage.
      shared.uLines.value = (Math.PI * 2) / Math.max(3, stage.height / 190);
      plate.material.uniforms.uPower.value =
        clamp(since / 0.15 + 0.35) * steady;
      beam.material.uniforms.uPower.value = clamp(since / 0.25) * steady;

      // The plate and its beam, then her shape unseen, then her light.
      renderer.render(stand, stage.camera);
      renderer.autoClear = false;
      studio.wear((part) =>
        part.kind === 'shadow' || part.kind === 'whisker' ? null : front,
      );
      renderer.render(scene, stage.camera);
      studio.wear((part) => {
        switch (part.kind) {
          case 'shadow':
            return null;
          case 'whisker':
            return since > PROJECTED * 0.6 ? strand : null;
          case 'eye':
            return irises.get(part);
          case 'pink':
            return rose;
          case 'leather':
            return bright;
          default:
            return cyan;
        }
      });
      renderer.render(scene, stage.camera);

      const { width, height } = stage;
      const u = stage.unit;

      if (petted < BREAK) {
        // The signal breaks: every strip of the picture slips its own way.
        const strip = Math.max(4, Math.round((stage.narrow ? 40 : 16) * u));
        const wild = (petted / BREAK) ** 1.5;

        for (let row = 0; row < height; row += strip) {
          const slip =
            (Math.random() - 0.5) *
            2 *
            130 *
            u *
            wild *
            (Math.random() > 0.4 ? 1 : 0);

          pen.drawImage(
            renderer.domElement,
            0,
            row,
            width,
            strip,
            slip,
            row,
            width,
            strip,
          );
        }
      } else if (petted < BREAK + FOLD) {
        // It folds into one bright line, as a screen that is switched off.
        const fold = ((petted - BREAK) / FOLD) ** 0.6;
        const high = Math.max(2 * u, height * (1 - fold));
        const middle = height * 0.55;

        pen.drawImage(
          renderer.domElement,
          0,
          0,
          width,
          height,
          0,
          middle - high / 2,
          width,
          high,
        );
        pen.globalCompositeOperation = 'lighter';
        pen.globalAlpha = fold;
        pen.drawImage(
          renderer.domElement,
          0,
          0,
          width,
          height,
          0,
          middle - high / 2,
          width,
          high,
        );
        pen.globalAlpha = 1;
        pen.globalCompositeOperation = 'source-over';
      } else {
        // The tear follows the pointer; with none, one goes up her by itself.
        const still = now - pointer.movedAt;
        const held = pointer.inside ? clamp((4200 - still) / 600) : 0;
        const round = (since + 1.5) % 2.5;
        const own = round < 0.85 ? Math.sin((round / 0.85) * Math.PI) * 0.5 : 0;
        const want =
          held > 0
            ? { top: pointer.top, strength: held }
            : { top: height * (0.86 - (round / 0.85) * 0.7), strength: own };

        tornAt = {
          top: want.top,
          strength: tornAt.strength + (want.strength - tornAt.strength) * 0.3,
        };
        torn(tornAt.top, tornAt.strength * clamp(since / 0.3), time);

        if (mist) {
          const [wide, high] = [Math.ceil(width / 7), Math.ceil(height / 7)];

          if (haze.width !== wide || haze.height !== high) {
            haze.width = wide;
            haze.height = high;
          }

          mist.clearRect(0, 0, wide, high);
          mist.drawImage(renderer.domElement, 0, 0, wide, high);
          pen.globalCompositeOperation = 'lighter';
          pen.globalAlpha = 0.6;
          pen.drawImage(haze, 0, 0, width, height);
          pen.globalAlpha = 1;
          pen.globalCompositeOperation = 'source-over';
        }
      }

      if (petted >= BREAK + FOLD * 0.6 && petted < BREAK + FOLD + GONE + 320) {
        const size = Math.round((stage.narrow ? 82 : 32) * u);

        pen.font = `600 ${size}px ${MONO}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillStyle = '#8df3ff';
        pen.globalAlpha =
          (Math.floor(petted / 90) % 2 ? 0.95 : 0.55) *
          clamp((BREAK + FOLD + GONE + 320 - petted) / 200);
        pen.fillText(WORDS[stage.locale].lost, width * 0.52, height * 0.5);
        pen.globalAlpha = 1;
      }
    },
    pet: (now) => {
      pettedAt = now;
    },
    dispose: () => {
      scene.remove(cat);
      [plate, beam].forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      [cyan, rose, bright, strand, front, ...irises.values()].forEach(
        (material) => material.dispose(),
      );
    },
  };
};

export default hologram;
