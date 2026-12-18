import {
  ACESFilmicToneMapping,
  BackSide,
  BufferAttribute,
  CircleGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type MeshPhysicalMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
} from 'three';
import type { LookMaker } from '../stage';

/** How long the metal takes to fill her shape when she arrives, in seconds. */
const FILL = 0.7;
/** How long a wave takes to run down her when she is petted. */
const WAVE = 0.95;
/** Where she starts and ends, from the floor up, with room to spare. */
const FLOOR = -1.45;
const TOP = 1.75;

/** The metals she is cast in: each pet pours the next one. */
const METALS = [0xe9ecf2, 0xffc247, 0xf29a80, 0x3b3b46, 0x9fd0ff];

/**
 * The room she reflects: nearly dark, with a few lit panels of the colours
 * of the site. It is only ever seen on her.
 */
const roomOf = (): Scene => {
  const room = new Scene();
  const lamp = (
    colour: number,
    power: number,
    wide: number,
    high: number,
    at: [number, number, number],
  ) => {
    const panel = new Mesh(
      new PlaneGeometry(wide, high),
      new MeshBasicMaterial({
        color: new Color(colour).multiplyScalar(power),
      }),
    );

    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };

  // The walls: a dusk that is light at the horizon, dim overhead and dark
  // underfoot. That line of light is what makes metal read as chrome.
  const walls = new SphereGeometry(30, 40, 28);
  const spots = walls.getAttribute('position');
  const shades = new Float32Array(spots.count * 3);
  const horizon = new Color(0.62, 0.6, 0.72);
  const overhead = new Color(0.07, 0.08, 0.16);
  const underfoot = new Color(0.012, 0.008, 0.02);
  const shade = new Color();

  for (let index = 0; index < spots.count; index += 1) {
    const up = spots.getY(index) / 30;

    shade
      .copy(horizon)
      .lerp(
        up > 0 ? overhead : underfoot,
        Math.min(1, Math.abs(up) / (up > 0 ? 0.55 : 0.12)) ** 0.7,
      )
      .toArray(shades, index * 3);
  }

  walls.setAttribute('color', new BufferAttribute(shades, 3));
  room.add(
    new Mesh(
      walls,
      new MeshBasicMaterial({ vertexColors: true, side: BackSide }),
    ),
  );
  // A soft white box in front and above, as in a photo studio.
  lamp(0xfff4e6, 4, 9, 5, [3, 10, 8]);
  // Pink on one side and behind, blue on the other: her outline is drawn
  // by what is behind her.
  lamp(0xff4d79, 7, 7, 14, [-12, 3, -4]);
  lamp(0x6f8dff, 6, 7, 14, [12, 4, -5]);
  lamp(0xff4d79, 3, 3, 9, [-10, 1, 7]);
  // A thin amber line low down, and thin white strips: they are what
  // draws the lines of a chrome shape.
  lamp(0xffb347, 5, 14, 0.7, [0, -4, 10]);
  lamp(0xffffff, 10, 0.5, 14, [-4, 5, 10]);
  lamp(0xffffff, 8, 0.4, 14, [7, 3, 8]);

  return room;
};

/**
 * Ravenna cast in liquid metal that mirrors a dark room with lights of the
 * colours of the site; her eyes stay amber glass. The metal rises into her
 * shape from a pool when she arrives. The pointer slides the reflections
 * around her; a pet sends a wave down her, and behind it she is another
 * metal.
 */
const chrome: LookMaker = (stage) => {
  const { studio, pointer } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes } = model;
  const scene = new Scene();
  const room = roomOf();
  const baker = new PMREMGenerator(renderer);
  const reflected = baker.fromScene(room, 0.03);
  const uniforms = {
    uTime: { value: 0 },
    uLevel: { value: TOP },
    uWave: { value: FLOOR },
    uWaving: { value: 0 },
    uFrom: { value: new Color(METALS[0]) },
    uTo: { value: new Color(METALS[0]) },
  };
  /** The metal: hers, or that of the pool she sits in, which has rings. */
  const liquid = (pooled: boolean): MeshStandardMaterial => {
    const made = new MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1,
      roughness: 0.07,
    });

    if (pooled) {
      made.defines = { ...made.defines, POOLED: '' };
    }

    made.onBeforeCompile = flowing;

    return made;
  };
  // Her eyes stay glass, and mirror the room less than the metal does.
  const glass = new Map(
    studio.parts
      .filter(({ kind }) => kind === 'eye')
      .map(({ mesh, own }) => {
        const copy = (own as MeshPhysicalMaterial).clone();

        copy.envMapIntensity = 0.3;

        return [mesh, copy] as const;
      }),
  );
  const turn = { x: 0, y: 0, headX: 0, headY: 0 };
  let which = 0;
  let arrivedAt = 0;
  let pettedAt = -Infinity;

  baker.dispose();

  const flowing: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWave;
        uniform float uWaving;
        varying vec3 vHer;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vHer = (modelMatrix * vec4(transformed, 1.0)).xyz;

        // The wave of a pet swells her as it goes down.
        float crest = exp(-pow((vHer.y - uWave) * 3.0, 2.0)) * uWaving;

        transformed += normalize(objectNormal)
          * sin((vHer.y - uWave) * 16.0) * 0.035 * crest;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uLevel;
        uniform float uWave;
        uniform float uWaving;
        uniform vec3 uFrom;
        uniform vec3 uTo;
        varying vec3 vHer;`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        // She fills from the floor up: above the metal there is nothing
        // of her yet, and its surface is never quite still.
        float surface = uLevel + sin(vHer.x * 9.0 + uTime * 11.0) * 0.03
          + sin(vHer.z * 7.0 - uTime * 8.0) * 0.02;

        if (vHer.y > surface) {
          discard;
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Behind the wave she is already the next metal.
        diffuseColor.rgb *= mix(
          uFrom, uTo, smoothstep(uWave - 0.1, uWave + 0.1, vHer.y)
        );`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Liquid: what she mirrors swims a little all the time, and a lot
        // where the wave is.
        float crest = exp(-pow((vHer.y - uWave) * 3.0, 2.0)) * uWaving;
        float swim = sin(vHer.y * 8.0 + vHer.x * 4.0 - uTime * 1.5) * 0.03
          + sin(vHer.x * 7.0 - vHer.y * 5.0 + uTime * 1.1) * 0.022;

        normal = normalize(normal + vec3(
          swim * 0.7,
          swim + cos((vHer.y - uWave) * 16.0) * 0.6 * crest,
          0.0
        ));

        #ifdef POOLED
          // Rings run out over the pool from where she sits.
          vec2 out2 = vHer.xz - vec2(0.14, 0.1);
          float ring = cos(length(out2 * vec2(1.0, 1.4)) * 15.0 - uTime * 2.6);

          normal = normalize(
            normal + vec3(normalize(out2 + 0.0001).x, 0.0, 0.6) * ring * 0.5
          );
        #endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // The brim of the metal as it rises catches the light.
        totalEmissiveRadiance += vec3(1.0, 0.95, 0.9)
          * smoothstep(0.07, 0.0, surface - vHer.y)
          * step(uLevel, ${(TOP - 0.01).toFixed(2)});`,
      );
  };

  const metal = liquid(false);
  const puddle = liquid(true);
  const pool = new Mesh(new CircleGeometry(1.08, 56), puddle);

  // The pool she rises from, and sits in.
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.14, -1.345, 0.1);
  pool.scale.set(1, 0.7, 1);
  scene.add(pool);
  scene.environment = reflected.texture;

  return {
    arrive: (now) => {
      arrivedAt = now;
      pettedAt = -Infinity;
      uniforms.uFrom.value.setHex(METALS[which]);
      uniforms.uTo.value.setHex(METALS[which]);
    },
    draw: (now) => {
      const time = now / 1000;
      const filled = Math.min(1, (now - arrivedAt) / 1000 / FILL);
      const waved = (now - pettedAt) / 1000 / WAVE;
      // Quick off the floor, slow to her ears.
      const level = FLOOR + (TOP - FLOOR) * (1 - (1 - filled) ** 2);

      stage.begin();
      scene.add(cat);
      studio.wear((part) => {
        if (part.kind === 'shadow') {
          return null;
        }

        // Her eyes and her whiskers are not metal: they show once the
        // metal has gone past them.
        if (part.kind === 'eye') {
          return level > 0.8 ? glass.get(part.mesh) : null;
        }

        if (part.kind === 'whisker') {
          return filled === 1 ? undefined : null;
        }

        return metal;
      });

      // The pointer slides what she mirrors around her; left alone, the
      // room turns slowly on its own.
      if (pointer.inside) {
        turn.y += (pointer.x * 2.4 - turn.y) * 0.12;
        turn.x += (pointer.y * 0.7 - turn.x) * 0.12;
      } else {
        turn.y += 0.007;
        turn.x += (0 - turn.x) * 0.05;
      }

      scene.environmentRotation.set(turn.x, turn.y, 0);
      turn.headY +=
        ((pointer.inside ? pointer.x * 0.28 : Math.sin(time * 0.6) * 0.2) -
          turn.headY) *
        0.08;
      turn.headX +=
        ((pointer.inside ? -pointer.y * 0.12 : 0) - turn.headX) * 0.08;
      head.rotation.set(turn.headX, turn.headY, -turn.headY * 0.15);
      cat.rotation.y = -0.14 + turn.headY * 0.2;
      tail.rotation.z = Math.sin(time * 1.6) * 0.1;
      eyes.forEach((eye) => {
        eye.scale.y = time % 4.4 < 0.13 ? 0.08 : 1;
      });

      if (waved >= 1 && uniforms.uWaving.value) {
        // The wave has gone through: she is the new metal all over.
        uniforms.uFrom.value.copy(uniforms.uTo.value);
        uniforms.uWaving.value = 0;
      }

      uniforms.uTime.value = time;
      uniforms.uLevel.value = level;
      uniforms.uWave.value =
        waved < 1 ? TOP + 0.4 - (TOP - FLOOR + 0.8) * waved : FLOOR - 1;

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.render(scene, stage.camera);
      stage.show();
    },
    pet: (now) => {
      // A pet while a wave is running lets it finish.
      if (uniforms.uWaving.value) {
        return;
      }

      which = (which + 1) % METALS.length;
      uniforms.uTo.value.setHex(METALS[which]);
      uniforms.uWaving.value = 1;
      pettedAt = now;
    },
    dispose: () => {
      scene.remove(cat);
      scene.environment = null;
      reflected.dispose();
      metal.dispose();
      puddle.dispose();
      glass.forEach((copy) => copy.dispose());
      pool.geometry.dispose();
      room.traverse((thing) => {
        if (thing instanceof Mesh) {
          thing.geometry.dispose();
          (thing.material as MeshBasicMaterial).dispose();
        }
      });
    },
  };
};

export default chrome;
