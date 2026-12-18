import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { Locale } from '../../../../types/project';
import type { LookMaker } from '../stage';

/** The shape of the picture: the one films had when noir was shot. */
const ACADEMY = 1.375;
/** How long the iris takes to open on her, in seconds. */
const IRIS = 0.75;
/** How long her eyes keep their colour after a pet, in seconds. */
const COLOUR = 1.9;
/** How many pictures a second the film runs at. */
const RATE = 24;
/** How far apart the slats of the blind are, and how thick. */
const SLAT_EVERY = 0.3;
const SLAT_THICK = 0.15;
const SANS = "'Plus Jakarta Sans Variable', system-ui, sans-serif";

const WORDS: Record<Locale, { line: string; purr: string }> = {
  es: { line: 'Era una noche oscura. Ella, más.', purr: '— Prrr.' },
  en: { line: 'It was a dark night. She was darker.', purr: '— Prrr.' },
};

const FILM_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
/**
 * Turns the shot into film: black and white, with grain, a flicker, the
 * odd scratch and speck of dust, darker corners, and the iris that opens
 * on her. Only the amber of her eyes can be let through in colour.
 */
const FILM_FRAGMENT = /* glsl */ `
  uniform sampler2D tShot;
  uniform vec2 uSize;
  uniform vec2 uWeave;
  uniform vec2 uIrisAt;
  uniform float uIris;
  uniform float uColour;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 at) {
    return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
  }

  vec3 toned(vec3 light) {
    // Black fur gives back very little: the film is made to see into it,
    // and to hold the wall from burning out.
    light = light / (light + 0.4) * 1.4;

    return mix(light, light * light * (3.0 - 2.0 * light), 0.35);
  }

  void main() {
    // The film never sits quite still in the gate.
    vec2 uv = vUv + uWeave;
    vec3 shot = texture2D(tShot, uv).rgb;
    float grey = dot(toned(shot), vec3(0.3, 0.59, 0.11));
    float most = max(shot.r, max(shot.g, shot.b));
    float least = min(shot.r, min(shot.g, shot.b));
    // The amber of her eyes: strong colour, more green than blue in it.
    float amber =
      smoothstep(0.45, 0.7, (most - least) / (most + 0.0001)) *
      smoothstep(0.02, 0.12, most) *
      smoothstep(1.3, 2.2, shot.g / (shot.b + 0.0001));
    vec3 picture = mix(
      vec3(grey) * vec3(1.0, 0.985, 0.955),
      toned(shot) * vec3(1.08, 1.0, 0.7),
      amber * uColour
    );
    vec2 dot = floor(vUv * uSize / 1.25);
    float grain = hash(dot + uSeed * 17.0) - 0.5;

    picture += grain * (0.035 + 0.075 * grey * (1.0 - grey) * 4.0);
    picture *= 0.96 + 0.07 * hash(vec2(uSeed, 3.0));

    // A scratch, some of the time, and specks of dust.
    float scratchAt = hash(vec2(floor(uSeed / 5.0), 9.0));
    float scratch =
      step(0.62, hash(vec2(floor(uSeed / 5.0), 2.0))) *
      smoothstep(1.4, 0.0, abs(vUv.x - scratchAt) * uSize.x) *
      step(0.3, hash(vec2(floor(vUv.y * 9.0), uSeed)));
    vec2 cell = floor(vUv * vec2(7.0, 5.0));
    vec2 speckAt = (cell + vec2(hash(cell + uSeed), hash(cell - uSeed))) /
      vec2(7.0, 5.0);
    float speck =
      step(0.93, hash(cell * 1.7 + uSeed)) *
      smoothstep(2.2, 0.6, length((vUv - speckAt) * uSize));

    picture += scratch * 0.3;
    picture = mix(picture, vec3(0.03), speck * 0.8);

    // Darker towards the corners, as old lenses are.
    vec2 fromCentre = (vUv - 0.5) * vec2(1.0, uSize.y / uSize.x) * 2.0;

    picture *= 1.0 - 0.5 * pow(length(fromCentre), 2.4);

    // The iris opens on her.
    vec2 fromIris = (vUv - uIrisAt) * vec2(uSize.x / uSize.y, 1.0);

    picture *= 1.0 - smoothstep(uIris - 0.03, uIris, length(fromIris));

    // The gate of the film has round corners.
    vec2 inGate = abs(vUv - 0.5) * uSize - (uSize * 0.5 - 14.0 * uSize.y / 600.0);
    float gate = 1.0 - smoothstep(
      -1.0,
      1.0,
      length(max(inGate, 0.0)) - 14.0 * uSize.y / 600.0
    );

    gl_FragColor = vec4(max(picture, 0.004), 1.0);
    #include <colorspace_fragment>
    gl_FragColor *= gate;
  }
`;

const smooth = (from: number, to: number, value: number): number => {
  const share = Math.max(0, Math.min(1, (value - from) / (to - from)));

  return share * share * (3 - 2 * share);
};

/**
 * Ravenna in a shot from a film noir: black and white, in the shape films
 * had then, with the light of a window coming through a blind and falling
 * in stripes on her and on the wall, where she throws her shadow. The
 * picture opens on her with an iris. The pointer moves the light behind
 * the blind; a pet lets the amber of her eyes through, alone in colour.
 */
const noir: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, eyes, ears, clock } = model;
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, ACADEMY, 0.1, 40);
  const shot = new WebGLRenderTarget(4, 4, { samples: 4 });
  const wall = new Mesh(
    new PlaneGeometry(16, 10),
    new MeshStandardMaterial({ color: 0x767676, roughness: 1 }),
  );
  const key = new DirectionalLight(0xffffff, 7.5);
  const kicker = new DirectionalLight(0xffffff, 3.2);
  const blind = new Group();
  const slat = new BoxGeometry(12, SLAT_THICK, 0.02);
  const post = new BoxGeometry(0.11, 12, 0.02);
  const dark = new MeshBasicMaterial({ color: 0x000000 });
  // Her whiskers are drawn the same lit or not: here they take the light,
  // and the stripes with it.
  const whisker = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
    transparent: true,
    opacity: 0.8,
  });
  const film = new ShaderMaterial({
    uniforms: {
      tShot: { value: shot.texture },
      uSize: { value: new Vector2(4, 4) },
      uWeave: { value: new Vector2() },
      uIrisAt: { value: new Vector2(0.6, 0.55) },
      uIris: { value: 0 },
      uColour: { value: 0 },
      uSeed: { value: 0 },
    },
    vertexShader: FILM_VERTEX,
    fragmentShader: FILM_FRAGMENT,
    blending: NoBlending,
    depthTest: false,
  });
  const screen = new Mesh(new PlaneGeometry(2, 2), film);
  const projector = new Scene();
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const from = new Vector3();
  const pose = { headX: 0, headY: 0, lightX: 0, lightY: 0, lids: 1 };
  let arrivedAt = 0;
  let pettedAt = -Infinity;

  wall.position.set(0, 0.4, -1.7);
  wall.receiveShadow = true;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4.5;
  key.shadow.camera.right = 4.5;
  key.shadow.camera.top = 4.5;
  key.shadow.camera.bottom = -4.5;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 24;
  key.shadow.bias = -0.0016;
  key.shadow.normalBias = 0.03;
  kicker.position.set(-4, 2.2, -1.2);

  for (let row = -20; row <= 20; row += 1) {
    const one = new Mesh(slat, dark);

    one.position.y = row * SLAT_EVERY;
    one.castShadow = true;
    blind.add(one);
  }

  // The frame of the window, across the slats.
  [-1.5, 1.9].forEach((x) => {
    const bar = new Mesh(post, dark);

    bar.position.x = x;
    bar.castShadow = true;
    blind.add(bar);
  });
  screen.frustumCulled = false;
  projector.add(screen);
  scene.add(
    wall,
    key,
    key.target,
    kicker,
    blind,
    new HemisphereLight(0xffffff, 0x000000, 0.13),
  );
  // A medium close-up, with her a little to one side: the wall and her
  // shadow have the rest of the picture.
  camera.position.set(-0.8, 0.6, 7.3);
  camera.lookAt(-0.42, 0.5, 0);

  /** Lets her take and throw shadows for this shot, and takes it back. */
  const shadows = (on: boolean) => {
    cat.traverse((part) => {
      if (part instanceof Mesh) {
        part.receiveShadow = on;
        part.castShadow = on && !(part instanceof InstancedMesh);
      }
    });
    studio.parts.forEach((part) => {
      if (part.kind === 'whisker' || part.kind === 'shadow') {
        part.mesh.castShadow = false;
      }
    });
  };

  return {
    ready: () => studio.furry(),
    arrive: (now) => {
      arrivedAt = now;
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const petted = (now - pettedAt) / 1000;
      const words = WORDS[stage.locale];
      // The picture: as wide as the stage lets it be.
      const wide = Math.round(stage.width * 0.95);
      const high = Math.round(wide / ACADEMY);
      const left = Math.round((stage.width - wide) / 2);
      const top = Math.round((stage.height - high) * 0.46);
      const inColour =
        smooth(0, 0.16, petted) * (1 - smooth(COLOUR - 0.5, COLOUR, petted));

      stage.begin();
      studio.wear((part) => {
        if (part.kind === 'shadow') {
          return null;
        }

        return part.kind === 'whisker' ? whisker : undefined;
      }, true);
      scene.add(cat);

      // The light behind the blind: where the pointer puts it, or drifting
      // as if a car went by outside.
      const wantX = pointer.inside ? pointer.x : Math.sin(time * 0.9) * 0.75;
      const wantY = pointer.inside ? pointer.y : Math.sin(time * 0.6 + 1) * 0.6;

      pose.lightX += (wantX - pose.lightX) * 0.08;
      pose.lightY += (wantY - pose.lightY) * 0.08;
      from
        .set(
          5.6 + pose.lightX * 1.6,
          2.8 + pose.lightY * 1.3,
          2.9 - pose.lightX * 1.4,
        )
        .normalize();
      key.position.copy(from).multiplyScalar(11);
      key.target.position.set(0, 0.3, 0);
      // The blind hangs between the light and her, square to the light.
      blind.position.copy(from).multiplyScalar(5.5);
      blind.lookAt(0, 0.3, 0);
      blind.rotateZ(-0.2 + pose.lightX * 0.22);
      blind.translateY(pose.lightY * SLAT_EVERY * 1.6);

      // She sits turned to the window and looks at who is watching.
      cat.rotation.y = 0.2;
      pose.headY +=
        ((pointer.inside ? pointer.x * 0.3 : Math.sin(time * 0.5) * 0.12) -
          0.32 -
          pose.headY) *
        0.06;
      pose.headX +=
        ((pointer.inside ? -pointer.y * 0.14 : 0) + 0.02 - pose.headX) * 0.06;
      head.rotation.set(pose.headX, pose.headY, -pose.headY * 0.12);
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      pose.lids += ((time % 4.6 < 0.14 ? 0.07 : 1) - pose.lids) * 0.45;
      eyes.forEach((eye, index) => {
        eye.rotation.y = (index === 0 ? -1 : 1) * 0.26 - pose.headY * 0.35;
        eye.scale.y = pose.lids;
      });
      clock.value = time;

      if (shot.width !== wide || shot.height !== high) {
        shot.setSize(wide, high);
      }

      shadows(true);
      renderer.shadowMap.enabled = true;
      renderer.setRenderTarget(shot);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.shadowMap.enabled = false;
      shadows(false);

      // The shot goes through the film, into its place on the stage.
      const still = Math.floor(time * RATE);

      film.uniforms.uSize.value.set(wide, high);
      film.uniforms.uSeed.value = still % 997;
      film.uniforms.uWeave.value.set(
        (Math.sin(still * 12.7) * 0.6) / wide,
        (Math.sin(still * 7.3) * 0.9) / high,
      );
      film.uniforms.uIris.value = smooth(0, IRIS, since) ** 1.4 * 1.5;
      film.uniforms.uColour.value = inColour;
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 0);
      renderer.setViewport(left, stage.height - top - high, wide, high);
      renderer.render(projector, flat);
      renderer.setViewport(0, 0, stage.width, stage.height);
      stage.show();

      // What is said under the picture, as films write it.
      const said = petted < COLOUR ? words.purr : words.line;
      const shown =
        petted < COLOUR ? 1 : smooth(IRIS * 0.8, IRIS * 0.8 + 0.3, since);

      if (!stage.narrow && shown > 0) {
        const size = Math.round(27 * stage.unit);

        pen.globalAlpha = shown;
        pen.font = `600 ${size}px ${SANS}`;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.lineJoin = 'round';
        pen.lineWidth = size * 0.28;
        pen.strokeStyle = 'rgba(0, 0, 0, 0.85)';
        pen.fillStyle = '#f6f1e4';
        pen.strokeText(said, left + wide / 2, top + high * 0.9);
        pen.fillText(said, left + wide / 2, top + high * 0.9);
        pen.globalAlpha = 1;
      }
    },
    pet: (now) => {
      pettedAt = now;
    },
    dispose: () => {
      scene.remove(cat);
      shot.dispose();
      [wall.geometry, slat, post, screen.geometry].forEach((shape) =>
        shape.dispose(),
      );
      [wall.material, dark, whisker, film].forEach((stuff) => stuff.dispose());
      key.dispose();
      kicker.dispose();
    },
  };
};

export default noir;
