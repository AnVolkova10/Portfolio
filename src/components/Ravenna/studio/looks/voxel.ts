import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix3,
  Matrix4,
  MeshStandardMaterial,
  Plane,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  type Mesh,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import type { LookMaker } from '../stage';
import type { Part } from '../studio';

/**
 * The side of a cube: a third of the way from her nose to the middle of an
 * eye, so that an eye is three cubes wide with its slit in the middle one.
 */
const CUBE = 0.09;
/** How many spots of her surface are looked at for each cube she may get. */
const LOOKS_PER_CUBE = 34;
/** How long her cubes take to drop in, the last one included, in seconds. */
const DROP = 0.5;
const FALL = 0.28;
/** A pet: how long she lies in a heap before she is built again. */
const HEAP_AT = 0.8;
const BUILT = 1.7;

/** What a cube is, by what most of her is in its place. */
interface Cell {
  x: number;
  y: number;
  z: number;
  seen: number;
  ear: number;
  iris: number;
  speck: number;
  pink: number;
  nose: number;
  out: Vector3;
}

/** The area of a part as it sits on her, to look at it its share of times. */
const areaOf = (mesh: Mesh, place: Matrix4): number => {
  const spots = mesh.geometry.getAttribute('position');
  const order = mesh.geometry.getIndex();
  const count = order ? order.count : spots.count;
  const [one, two, three] = [new Vector3(), new Vector3(), new Vector3()];
  let area = 0;

  for (let index = 0; index < count; index += 3) {
    const at = (corner: number) => (order ? order.getX(corner) : corner);

    one.fromBufferAttribute(spots, at(index)).applyMatrix4(place);
    two.fromBufferAttribute(spots, at(index + 1)).applyMatrix4(place);
    three.fromBufferAttribute(spots, at(index + 2)).applyMatrix4(place);
    area += two.sub(one).cross(three.sub(one)).length() / 2;
  }

  return area;
};

/**
 * Ravenna made of small cubes: her surface is looked at all over, and a
 * cube is put wherever there is some of her. They drop in and stack from
 * the floor up when she arrives. The cubes under the pointer sink like
 * keys and a ripple runs out from it; a pet brings her down in a heap, and
 * she is built again cube by cube.
 */
const voxel: LookMaker = (stage) => {
  const { studio, pointer } = stage;
  const { renderer, model } = studio;
  const { cat } = model;
  const cube = CUBE;
  const scene = new Scene();
  const cells = new Map<number, Cell>();
  const waiting: Part[] = studio.parts.filter(
    ({ kind, mesh }) =>
      kind !== 'shadow' &&
      kind !== 'whisker' &&
      // Her smile is a thread: no cube for it.
      mesh.geometry.type !== 'TorusGeometry',
  );
  const uniforms = {
    uCube: { value: cube },
    uArrive: { value: 0 },
    uHeap: { value: 99 },
    uTime: { value: 0 },
    uFloor: { value: -1.3 },
    uBlink: { value: 0 },
    uPointer: { value: new Vector3(0, 0, 0) },
  };
  const stuff = new MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 });
  const box = new BoxGeometry(cube * 0.9, cube * 0.9, cube * 0.9);
  const ray = new Raycaster();
  const wall = new Plane(new Vector3(0, 0, 1), -0.4);
  const where = new Vector2();
  const spot = new Vector3();
  const touch = { x: 0, y: 0, strength: 0 };
  /** The middle of each eye, in cubes. */
  const eyeAt: { x: number; y: number }[] = [];
  /** How to tell where a spot of her falls on her right ear, the torn one. */
  let onTornEar: Matrix4 | null = null;
  let blocks: InstancedMesh | null = null;
  let building = 0;
  let arrivedAt = 0;
  let pettedAt = -Infinity;

  stuff.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aOut;
        attribute vec4 aSeed;
        attribute float aGlow;
        uniform float uCube;
        uniform float uArrive;
        uniform float uHeap;
        uniform float uTime;
        uniform float uFloor;
        uniform vec3 uPointer;
        varying float vLift;
        varying float vGlow;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec3 home = instanceMatrix[3].xyz;
        // She arrives from above, the cubes nearest the floor first.
        float drop = clamp((uArrive - aSeed.w * ${DROP.toFixed(2)}) / ${FALL.toFixed(2)}, 0.0, 1.0);
        vec3 shift = vec3(0.0, (1.0 - drop * drop) * 2.4, 0.0);
        // Petted, every cube falls where it may, and then goes back up.
        float fall = clamp((uHeap - aSeed.x * 0.2) / 0.36, 0.0, 1.0);
        float rise = clamp((uHeap - ${HEAP_AT.toFixed(2)} - aSeed.w * 0.55) / 0.3, 0.0, 1.0);
        vec3 heap = vec3(
          home.x * 0.45 + (aSeed.y - 0.5) * 1.5,
          0.0,
          home.z * 0.4 + (aSeed.z - 0.5) * 0.9
        );

        heap.y = uFloor + max(0.0, 0.62 - abs(heap.x) * 0.6) * aSeed.x;
        heap = floor(heap / uCube + 0.5) * uCube;
        fall *= fall;
        rise = 1.0 - pow(1.0 - rise, 3.0);

        float down = fall * (1.0 - rise);

        shift += (heap - home) * down;
        // Each cube turns over as it falls.
        float turn = down * (1.0 - down) * 4.0 * (aSeed.y - 0.5) * 6.0;
        vec3 turned = vec3(
          transformed.x * cos(turn) - transformed.y * sin(turn),
          transformed.x * sin(turn) + transformed.y * cos(turn),
          transformed.z
        );

        // Under the pointer the cubes sink like keys; around it a ripple
        // runs out, and goes with it.
        float far = length(home.xy - uPointer.xy);
        float press = smoothstep(0.34, 0.0, far);
        float ring = sin(far * 8.0 - uTime * 7.0)
          * smoothstep(1.25, 0.2, far) * smoothstep(0.05, 0.3, far);
        // Her eyes and her nose keep their place: a face must stay a face.
        float alive = uPointer.z * (1.0 - down) * drop * (1.0 - step(0.2, aGlow));

        shift += aOut * (ring * 0.032 - press * 0.075) * alive;
        vLift = max(0.0, ring) * alive;
        vGlow = aGlow;

        vec4 mvPosition = modelViewMatrix
          * vec4(home + turned * step(0.001, drop) + shift, 1.0);

        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uBlink;
        varying float vLift;
        varying float vGlow;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // The crest of the ripple catches the light.
        diffuseColor.rgb *= 1.0 + vLift * 0.9;
        // A blink: the cubes of her eyes go as dark as the rest of her.
        float lit = vGlow * (1.0 - uBlink * step(0.45, vGlow));

        diffuseColor.rgb = mix(
          diffuseColor.rgb, vec3(0.02, 0.018, 0.024), uBlink * step(0.45, vGlow)
        );`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * lit
          + vec3(1.0, 0.3, 0.45) * vLift * 0.05;`,
      );
  };

  // Black cubes on a black page: a warm light in front and two coloured
  // ones behind, so every face of a cube is its own shade.
  const key = new DirectionalLight(0xfff1de, 5.2);
  const rim = new DirectionalLight(0xff4d79, 4.2);
  const cool = new DirectionalLight(0x8fa6ee, 3.4);
  const fill = new PointLight(0xffffff, 3, 12);

  key.position.set(2.2, 4.5, 4);
  rim.position.set(-4, 2.5, -2.5);
  cool.position.set(4, 3, -2);
  fill.position.set(-0.5, -0.4, 3.2);
  scene.add(new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.5), key, rim, cool, fill);

  /** Looks at one part of her all over, and counts what is in each place. */
  const lookAt = ({ mesh, kind, home }: Part) => {
    studio.rest();
    cat.updateMatrixWorld(true);

    // Where the part is on her, however the page has her turned.
    const place = new Matrix4()
      .copy(cat.matrixWorld)
      .invert()
      .multiply(mesh.matrixWorld);
    const facing = new Matrix3().getNormalMatrix(place);
    const sampler = new MeshSurfaceSampler(mesh).build();
    const times = Math.round(
      (areaOf(mesh, place) / (cube * cube)) * LOOKS_PER_CUBE,
    );
    const local = new Vector3();
    const out = new Vector3();
    const isRightEye = place.elements[12] < 0;
    const isEar = home === 'ear';

    if (kind === 'eye') {
      eyeAt.push({
        x: Math.round(place.elements[12] / cube),
        y: Math.round(place.elements[13] / cube),
      });
    }

    // The nick of her right ear is hardly bigger than a cube: the ear is
    // kept, to leave out the cubes that would fill the cut.
    if (isEar && isRightEye && kind === 'fur' && !onTornEar) {
      onTornEar = place.clone().invert();
    }

    for (let index = 0; index < times; index += 1) {
      sampler.sample(local, out);
      spot.copy(local).applyMatrix4(place);
      out.applyMatrix3(facing).normalize();

      let what: 'fur' | 'iris' | 'speck' | 'pink' | 'nose' = 'fur';

      if (kind === 'eye') {
        // Only the front of an eye is seen: the rest is under her lids.
        if (local.z < 0 || Math.hypot(local.x, local.y) > 0.16) {
          continue;
        }

        const speck =
          isRightEye &&
          Math.min(
            Math.hypot(local.x + 0.09, local.y + 0.055),
            Math.hypot(local.x + 0.045, local.y + 0.105),
          ) < 0.05;

        what = speck ? 'speck' : 'iris';
      } else if (kind === 'pink') {
        // The pink of an ear is seen from the front only.
        what = out.z > 0.3 ? 'pink' : 'fur';
      } else if (kind === 'leather') {
        what = 'nose';
      }

      const x = Math.round(spot.x / cube);
      const y = Math.round(spot.y / cube);
      const z = Math.round(spot.z / cube);
      const name = (x + 64) | ((y + 64) << 7) | ((z + 64) << 14);
      let cell = cells.get(name);

      if (!cell) {
        cell = {
          x,
          y,
          z,
          seen: 0,
          ear: 0,
          iris: 0,
          speck: 0,
          pink: 0,
          nose: 0,
          out: new Vector3(),
        };
        cells.set(name, cell);
      }

      cell.seen += 1;
      cell.ear += isEar ? 1 : 0;
      cell.out.add(out);

      if (what !== 'fur') {
        cell[what] += 1;
      }
    }
  };
  /** Puts a cube in every place where enough of her was seen. */
  const stack = () => {
    const kept = [...cells.values()].filter((cell) => {
      if (cell.ear && onTornEar) {
        spot
          .set(cell.x * cube, cell.y * cube, cell.z * cube)
          .applyMatrix4(onTornEar);

        // The cut goes in from the outer edge, two thirds of the way up.
        if (spot.x < -0.07 && spot.y > 0.38 && spot.y < 0.53) {
          return false;
        }
      }

      // The tips of her ears are thin: a little of them is enough there.
      return cell.seen >= 4 || cell.ear >= 2;
    });
    const made = new InstancedMesh(box, stuff, kept.length);
    const outs = new Float32Array(kept.length * 3);
    const seeds = new Float32Array(kept.length * 4);
    const glows = new Float32Array(kept.length);
    const place = new Matrix4();
    const tint = new Color();
    const fur = new Color(0x27232d);
    const lows = kept.map((cell) => cell.y);
    const floor = Math.min(...lows);
    const top = Math.max(...lows);

    kept.forEach((cell, index) => {
      const eye = cell.iris + cell.speck;
      // An eye is three cubes by three, the slit down its middle: at this
      // size, counting alone would leave it lopsided.
      const whose = eyeAt.find(
        (at) => Math.abs(cell.x - at.x) <= 1 && Math.abs(cell.y - at.y) <= 1,
      );
      let glow = 0;

      if (whose && eye >= 3 && eye > cell.seen * 0.1) {
        if (cell.x === whose.x) {
          tint.setHex(0x050307);
          glow = 0.46;
        } else if (cell.speck > eye * 0.3) {
          tint.setHex(0x6e340c);
          glow = 0.5;
        } else {
          tint.setHex(0xf2a300);
          glow = 0.6;
        }
      } else if (cell.nose > cell.seen * 0.12) {
        tint.setHex(0xd9607c);
        glow = 0.3;
      } else if (cell.pink > cell.seen * 0.22) {
        tint.setHex(0xd9607c);
        glow = 0.22;
      } else {
        // No two cubes the same black.
        tint.copy(fur).multiplyScalar(0.55 + Math.random() * 0.9);
      }

      place.makeTranslation(cell.x * cube, cell.y * cube, cell.z * cube);
      made.setMatrixAt(index, place);
      made.setColorAt(index, tint);
      cell.out.normalize().toArray(outs, index * 3);
      seeds.set(
        [
          Math.random(),
          Math.random(),
          Math.random(),
          // Its turn to drop: by how high it sits, and a little by chance.
          Math.min(
            1,
            ((cell.y - floor) / (top - floor)) * 0.86 + Math.random() * 0.14,
          ),
        ],
        index * 4,
      );
      glows[index] = glow;
    });
    box.setAttribute('aOut', new InstancedBufferAttribute(outs, 3));
    box.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4));
    box.setAttribute('aGlow', new InstancedBufferAttribute(glows, 1));
    uniforms.uFloor.value = floor * cube;
    // Her cubes go far from where they sit: she is always drawn.
    made.frustumCulled = false;
    scene.add(made);
    blocks = made;
    cells.clear();
  };
  // She is looked at a part at a time, between two frames of the page.
  const lookNext = () => {
    const next = waiting.shift();

    if (next) {
      lookAt(next);
      building = window.setTimeout(lookNext, 0);
    } else {
      stack();
    }
  };

  building = window.setTimeout(lookNext, 0);

  return {
    ready: () => blocks !== null,
    arrive: (now) => {
      arrivedAt = now;
      pettedAt = -Infinity;
    },
    draw: (now) => {
      const time = now / 1000;

      stage.begin();

      if (!blocks) {
        return;
      }

      // She turns a little, as a thing on a stand: cubes have sides.
      blocks.rotation.y =
        -0.14 +
        Math.sin(time * 0.6) * 0.2 +
        (pointer.inside ? pointer.x * 0.2 : 0);
      blocks.scale.y = 1 + Math.sin(time * 1.4) * 0.006;
      blocks.updateMatrixWorld(true);

      // With no pointer on her, a touch wanders over her on its own.
      const own = pointer.inside;
      const wantX = own ? pointer.x : Math.sin(time * 0.9) * 0.42;
      const wantY = own ? pointer.y : Math.sin(time * 0.63 + 1) * 0.5 - 0.08;

      touch.x += (wantX - touch.x) * 0.25;
      touch.y += (wantY - touch.y) * 0.25;
      touch.strength += ((own ? 1 : 0.55) - touch.strength) * 0.08;
      where.set(touch.x, touch.y);
      ray.setFromCamera(where, stage.camera);

      if (ray.ray.intersectPlane(wall, spot)) {
        blocks.worldToLocal(spot);
        uniforms.uPointer.value.set(spot.x, spot.y, touch.strength);
      }

      uniforms.uTime.value = time;
      uniforms.uArrive.value = (now - arrivedAt) / 1000;
      uniforms.uHeap.value = Math.min(99, (now - pettedAt) / 1000);
      uniforms.uBlink.value = time % 4.3 < 0.14 ? 1 : 0;

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.render(scene, stage.camera);
      stage.show();
    },
    pet: (now) => {
      // A pet while she is down leaves her to get up.
      if ((now - pettedAt) / 1000 > BUILT * 0.6) {
        pettedAt = now;
      }
    },
    dispose: () => {
      window.clearTimeout(building);
      box.dispose();
      stuff.dispose();
      blocks?.dispose();
      [key, rim, cool, fill].forEach((light) => light.dispose());
    },
  };
};

export default voxel;
