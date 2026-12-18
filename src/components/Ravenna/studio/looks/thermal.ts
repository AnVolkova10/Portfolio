import {
  DataTexture,
  LinearFilter,
  Mesh,
  NoBlending,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { LookMaker } from '../stage';
import type { Part } from '../studio';

const MONO = "'JetBrains Mono Variable', Consolas, monospace";
/** How tall the picture of her warmth is, in dots: heat cameras see little. */
const SENSOR = 180;
/** The warmth left by the pointer: a small picture, across and down. */
const TOUCH = 48;
/** How long a touch stays warm, in seconds, before most of it is gone. */
const LINGER = 1.3;
/** A cat's own warmth, in degrees, and the ends of the scale. */
const NORMAL = 38.6;
const SCALE = [20, 40] as const;
/** How long the camera takes to find its range when she arrives. */
const RANGED = 0.75;

// How warm each spot of her is, from 0 to 1: more where the part is warm,
// along it or at its front, and where it faces the camera.
const HEAT_VERTEX = /* glsl */ `
  uniform float uBase;
  uniform float uAlong;
  uniform float uFront;
  varying float vHeat;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    float facing = abs(dot(normalize(normalMatrix * normal), normalize(-seen.xyz)));

    vHeat = (uBase + uAlong * uv.x + uFront * max(0.0, normalize(normal).z)) *
      (0.5 + 0.5 * pow(facing, 0.85));
    gl_Position = projectionMatrix * seen;
  }
`;
const HEAT_FRAGMENT = /* glsl */ `
  varying float vHeat;

  void main() {
    gl_FragColor = vec4(vHeat, 0.0, 0.0, 1.0);
  }
`;

const SCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
// The small picture of her warmth, shown large and soft as a heat camera
// shows it, in its colours: from the dark blue of what is cold, through
// purple, red and orange, to the pale yellow of what is warmest.
const SCREEN_FRAGMENT = /* glsl */ `
  uniform sampler2D uHeat;
  uniform sampler2D uTouch;
  uniform vec2 uTexel;
  uniform vec2 uGrain;
  uniform float uWarm;
  uniform float uGain;
  uniform float uShown;
  uniform float uTime;
  uniform vec2 uCoarse;
  varying vec2 vUv;

  vec3 palette(float heat) {
    vec3 colour = vec3(0.02, 0.01, 0.12);

    colour = mix(colour, vec3(0.12, 0.05, 0.46), smoothstep(0.0, 0.2, heat));
    colour = mix(colour, vec3(0.5, 0.08, 0.6), smoothstep(0.2, 0.4, heat));
    colour = mix(colour, vec3(0.88, 0.17, 0.3), smoothstep(0.4, 0.57, heat));
    colour = mix(colour, vec3(0.99, 0.5, 0.1), smoothstep(0.57, 0.73, heat));
    colour = mix(colour, vec3(1.0, 0.87, 0.26), smoothstep(0.73, 0.88, heat));
    colour = mix(colour, vec3(1.0, 1.0, 0.93), smoothstep(0.88, 1.0, heat));

    return colour;
  }

  float speck(vec2 at) {
    return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    // Before it has focused, the camera sees her in a few large squares.
    vec2 at = uCoarse.y > 0.0 ? (floor(vUv * uCoarse) + 0.5) / uCoarse : vUv;
    vec4 soft = texture2D(uHeat, at) * 0.2;

    for (int step = 0; step < 8; step += 1) {
      float turn = float(step) * 0.7854;
      vec2 way = vec2(cos(turn), sin(turn)) * uTexel;

      soft += texture2D(uHeat, at + way * 1.6) * 0.07;
      soft += texture2D(uHeat, at + way * 3.8) * 0.03;
    }

    // Where she is not, only the warmth of the air around her, and a trace
    // of the hand that went by.
    float her = smoothstep(0.0, 0.85, soft.a);
    float touch = texture2D(uTouch, vUv).r;
    float heat = soft.r + touch * (0.08 + 0.2 * her) + (uWarm + uGain) * her;

    heat += (speck(floor(vUv * uGrain) + floor(uTime * 18.0)) - 0.5) * 0.04 *
      smoothstep(0.0, 0.1, heat);

    float shown = smoothstep(0.015, 0.2, heat) * uShown;

    gl_FragColor = vec4(palette(clamp(heat, 0.0, 1.0)) * shown, shown);
  }
`;

const clamp = (value: number, low = 0, high = 1): number =>
  Math.max(low, Math.min(high, value));

/** How warm a part of her is: [base, more along it, more at its front]. */
const warmthOf = (part: Part, spot: Vector3): [number, number, number] => {
  const round = part.mesh.geometry.type === 'SphereGeometry';

  switch (part.kind) {
    case 'eye':
      return [1.04, 0, 0];
    case 'lid':
      return [0.9, 0, 0];
    case 'pink':
      // The inside of her ears: thin skin, and the blood near it.
      return [1.02, 0, 0];
    case 'leather':
      // Her nose is wet, and so it reads cold.
      return [round ? 0.3 : 0.55, 0, 0];
    default:
      break;
  }

  if (part.home === 'ear') {
    return [0.56, 0, 0];
  }

  if (part.home === 'tail') {
    // Colder towards its tip.
    return round ? [0.4, 0, 0] : [0.64, -0.24, 0];
  }

  if (part.home === 'head') {
    // Her cheeks are long fur; her face is short, and lets more through.
    return Math.abs(spot.x) > 0.3 && round ? [0.56, 0, 0.1] : [0.64, 0, 0.2];
  }

  // Her paws are cold; her long fur keeps her warmth in, her belly less.
  if (spot.y < -1.15) {
    return [0.46, 0, 0];
  }

  return part.mesh.geometry.type === 'LatheGeometry'
    ? [0.5, 0, 0.25]
    : [0.5, 0, 0.1];
};

/**
 * Ravenna as a heat camera sees her: warm in pale yellow and cold in dark
 * blue, soft at the edges as those cameras are, with the scale at the side
 * and her temperature read off her brow. The camera finds its range when
 * she arrives. The pointer leaves warmth on her that fades, as a hand does;
 * petted, she warms up all over and the reading climbs.
 */
const thermal: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears } = model;
  const scene = new Scene();
  const screen = new Scene();
  const spot = new Vector3();
  const warmths = new Map<Part, ShaderMaterial>();
  const sensor = new WebGLRenderTarget(SENSOR, SENSOR, { samples: 4 });
  const marks = new Float32Array(TOUCH * TOUCH);
  const bytes = new Uint8Array(TOUCH * TOUCH);
  const touch = new DataTexture(
    bytes,
    TOUCH,
    TOUCH,
    RedFormat,
    UnsignedByteType,
  );
  const uniforms = {
    uHeat: { value: sensor.texture },
    uTouch: { value: touch },
    uTexel: { value: new Vector2(1 / SENSOR, 1 / SENSOR) },
    uGrain: { value: new Vector2(SENSOR, SENSOR) },
    uWarm: { value: 0 },
    uGain: { value: 0 },
    uShown: { value: 1 },
    uTime: { value: 0 },
    uCoarse: { value: new Vector2(0, 0) },
  };
  const glass = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms,
      vertexShader: SCREEN_VERTEX,
      fragmentShader: SCREEN_FRAGMENT,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
    }),
  );
  const last = { x: -1, y: -1 };
  let arrivedAt = 0;
  let drawnAt = 0;
  let warm = 0;
  let read = NORMAL;

  touch.magFilter = LinearFilter;
  touch.minFilter = LinearFilter;
  glass.frustumCulled = false;
  screen.add(glass);
  studio.rest();
  cat.updateMatrixWorld(true);
  studio.parts.forEach((part) => {
    if (part.kind === 'shadow' || part.kind === 'whisker') {
      return;
    }

    const [base, along, front] = warmthOf(
      part,
      part.mesh.getWorldPosition(spot),
    );

    warmths.set(
      part,
      new ShaderMaterial({
        uniforms: {
          uBase: { value: base },
          uAlong: { value: along },
          uFront: { value: front },
        },
        vertexShader: HEAT_VERTEX,
        fragmentShader: HEAT_FRAGMENT,
      }),
    );
  });

  /** Warms the marks around a spot, given from 0 to 1 across and up. */
  const warmAt = (x: number, y: number, much: number): void => {
    const reach = 5.2;
    const [column, row] = [x * TOUCH, y * TOUCH];

    for (
      let down = Math.max(0, Math.floor(row - reach * 2));
      down < Math.min(TOUCH, row + reach * 2);
      down += 1
    ) {
      for (
        let across = Math.max(0, Math.floor(column - reach * 2));
        across < Math.min(TOUCH, column + reach * 2);
        across += 1
      ) {
        const far = ((across - column) ** 2 + (down - row) ** 2) / reach ** 2;
        const at = down * TOUCH + across;

        marks[at] = Math.min(1, marks[at] + much * Math.exp(-far));
      }
    }
  };
  /** Warms a line of marks, so a quick hand leaves a trail and not dots. */
  const stroke = (x: number, y: number, much: number): void => {
    const steps =
      last.x < 0
        ? 1
        : Math.max(
            1,
            Math.ceil(Math.hypot(x - last.x, y - last.y) * TOUCH * 0.6),
          );

    for (let step = 1; step <= steps; step += 1) {
      const along = last.x < 0 ? 1 : step / steps;

      warmAt(
        last.x + (x - last.x) * along,
        last.y + (y - last.y) * along,
        much / steps,
      );
    }

    last.x = x;
    last.y = y;
  };

  return {
    arrive: (now) => {
      arrivedAt = now;
      drawnAt = now;
      marks.fill(0);
      last.x = -1;
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const passed = Math.min(0.1, (now - drawnAt) / 1000);
      const u = stage.unit;
      const high = Math.round(stage.narrow ? SENSOR * 0.6 : SENSOR);
      const wide = Math.max(8, Math.round((high * stage.width) / stage.height));

      drawnAt = now;
      stage.begin();
      scene.add(cat);
      head.rotation.y =
        Math.sin(time * 0.6) * 0.22 + (pointer.inside ? pointer.x * 0.25 : 0);
      head.rotation.x = Math.sin(time * 0.43) * 0.07;
      tail.rotation.z = Math.sin(time * 1.6) * 0.12;
      cat.scale.y = 1 + Math.sin(time * 1.4) * 0.01;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      eyes.forEach((eye) => {
        eye.scale.y = time % 4.4 < 0.14 ? 0.08 : 1;
      });

      // The warmth the pointer leaves, and what is left of what it left.
      const fade = Math.exp(-passed / LINGER);

      for (let at = 0; at < marks.length; at += 1) {
        marks[at] *= fade;
      }

      const idle = now - pointer.movedAt;

      if (pointer.inside && idle < 1200) {
        stroke(
          pointer.left / stage.width,
          1 - pointer.top / stage.height,
          passed * 3.4,
        );
      } else {
        last.x = -1;

        // Nobody near: a stroke goes down her chest by itself now and then.
        const round = (since + 2.5) % 3.4;

        if (idle > 4000 && round < 0.7) {
          warmAt(0.4 + round * 0.2, 0.72 - round * 0.52, passed * 2.6);
        }
      }

      for (let at = 0; at < marks.length; at += 1) {
        bytes[at] = marks[at] * 255;
      }

      touch.needsUpdate = true;

      // Petted, she warms up all over, and it wears off.
      warm *= Math.exp(-passed / 1.5);
      read += (NORMAL + warm * 5 - read) * Math.min(1, passed * 5);

      if (sensor.width !== wide || sensor.height !== high) {
        sensor.setSize(wide, high);
        uniforms.uTexel.value.set(1 / wide, 1 / high);
        uniforms.uGrain.value.set(wide, high);
      }

      uniforms.uWarm.value = warm;
      // The camera opens too bright and settles into its range.
      uniforms.uGain.value = 0.55 * (1 - clamp(since / RANGED)) ** 2;

      // And focuses in steps: a few squares, then more, then all it has.
      const squares =
        since < 0.16 ? 9 : since < 0.32 ? 18 : since < 0.48 ? 40 : 0;

      uniforms.uCoarse.value.set((squares * wide) / high, squares);
      uniforms.uShown.value = clamp(since / 0.12);
      uniforms.uTime.value = time;

      studio.wear((part) => warmths.get(part) ?? null);
      renderer.setRenderTarget(sensor);
      renderer.render(scene, stage.camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, stage.camera);
      stage.show();

      // What the camera writes over its picture.
      const written = clamp((since - 0.2) / 0.3);
      const degrees = read
        .toFixed(1)
        .replace('.', stage.locale === 'es' ? ',' : '.');
      const size = Math.round((stage.narrow ? 78 : 34) * u);

      // The spot it reads: her brow.
      spot.set(0, 0.2, 0.66);
      head.localToWorld(spot).project(stage.camera);

      const x = (spot.x * 0.5 + 0.5) * stage.width;
      const y = (0.5 - spot.y * 0.5) * stage.height;
      const arm = (stage.narrow ? 26 : 14) * u;

      pen.globalAlpha = written;
      // Dark under white: it shows on what is warm and on what is cold.
      [
        ['#0d0d0f', 2.2],
        ['#ffffff', 1],
      ].forEach(([colour, bold]) => {
        pen.strokeStyle = colour as string;
        pen.lineWidth =
          Math.max(1, (stage.narrow ? 4.5 : 2.4) * u) * (bold as number);
        pen.beginPath();
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].forEach(([across, down]) => {
          pen.moveTo(x + across * arm * 0.5, y + down * arm * 0.5);
          pen.lineTo(x + across * arm * 1.5, y + down * arm * 1.5);
        });
        pen.stroke();
      });
      pen.fillStyle = '#ffffff';
      pen.font = `600 ${size}px ${MONO}`;
      pen.textAlign = 'left';
      pen.textBaseline = 'top';
      pen.fillText(`${degrees} °C`, stage.width * 0.04, stage.height * 0.045);

      // The scale, at the side: what each colour means.
      const bar = {
        left: stage.width * (stage.narrow ? 0.9 : 0.925),
        top: stage.height * 0.06,
        wide: Math.max(3, (stage.narrow ? 26 : 16) * u),
        high: stage.height * (stage.narrow ? 0.3 : 0.3),
      };
      const colours = pen.createLinearGradient(
        0,
        bar.top,
        0,
        bar.top + bar.high,
      );

      [
        [0, '#fffff0'],
        [0.12, '#ffde42'],
        [0.27, '#fc801a'],
        [0.43, '#e02b4d'],
        [0.6, '#801499'],
        [0.8, '#1f0d75'],
        [1, '#05031f'],
      ].forEach(([at, colour]) =>
        colours.addColorStop(at as number, colour as string),
      );
      pen.fillStyle = colours;
      pen.fillRect(bar.left, bar.top, bar.wide, bar.high);
      pen.lineWidth = Math.max(1, 1.2 * u);
      pen.globalAlpha = written * 0.7;
      pen.strokeRect(bar.left, bar.top, bar.wide, bar.high);

      // Where her warmth falls on the scale.
      const mark =
        bar.top +
        bar.high * (1 - clamp((read - SCALE[0]) / (SCALE[1] - SCALE[0])));

      pen.globalAlpha = written;
      pen.fillStyle = '#ffffff';
      pen.beginPath();
      pen.moveTo(bar.left - 4 * u, mark);
      pen.lineTo(bar.left - (stage.narrow ? 30 : 16) * u, mark - 7 * u);
      pen.lineTo(bar.left - (stage.narrow ? 30 : 16) * u, mark + 7 * u);
      pen.fill();

      if (!stage.narrow) {
        pen.font = `500 ${Math.round(25 * u)}px ${MONO}`;
        pen.textAlign = 'right';
        pen.textBaseline = 'top';
        pen.fillText(
          `${SCALE[0]}°`,
          bar.left + bar.wide,
          bar.top + bar.high + 8 * u,
        );
        pen.textBaseline = 'bottom';
        pen.fillText(`${SCALE[1]}°`, bar.left + bar.wide, bar.top - 4 * u);
      }

      pen.globalAlpha = 1;
    },
    pet: () => {
      warm = Math.min(0.2, warm + 0.1);
    },
    dispose: () => {
      scene.remove(cat);
      sensor.dispose();
      touch.dispose();
      glass.geometry.dispose();
      glass.material.dispose();
      warmths.forEach((material) => material.dispose());
    },
  };
};

export default thermal;
