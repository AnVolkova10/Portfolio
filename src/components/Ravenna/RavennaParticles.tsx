import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix3,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
  type Mesh,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { bareCat, catCamera, kindOf, meshesOf } from './bareCat';
import type { LateLookProps } from './looks';

/** How many points a square unit of her gets. */
const DENSITY = 2600;
/** The side of the picture of her that says what is in front of what. */
const MASK = 512;
/** How long the points take to gather when she arrives: her turn is short. */
const GATHER = 0.65;
/** How long a pet goes on in her dust, in seconds. */
const PET = 2.4;

/** Paints how far each dot of her is from the camera, in two colours. */
const DEPTH_VERTEX = /* glsl */ `
  varying float vFar;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);

    vFar = clamp((-seen.z - 6.0) / 5.0, 0.0, 1.0);
    gl_Position = projectionMatrix * seen;
  }
`;
const DEPTH_FRAGMENT = /* glsl */ `
  varying float vFar;

  void main() {
    float steps = vFar * 255.0;

    gl_FragColor = vec4(floor(steps) / 255.0, fract(steps), 0.0, 1.0);
  }
`;

const VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute vec3 aSeed;
  attribute vec3 aOut;
  attribute float aSize;
  uniform float uTime;
  uniform float uBurst;
  uniform float uHeight;
  uniform float uPet;
  uniform vec3 uPetAt;
  uniform vec3 uPointer;
  varying vec3 vColor;
  varying float vFade;

  void main() {
    vec3 spot = position;

    // Every point breathes on its own.
    spot += 0.014 * vec3(
      sin(uTime * 1.3 + aSeed.x * 40.0),
      cos(uTime * 1.1 + aSeed.y * 40.0),
      sin(uTime * 0.9 + aSeed.z * 40.0)
    );

    // The pointer parts her like dust.
    vec3 away = spot - uPointer;
    away.z *= 0.3;
    float near = smoothstep(0.7, 0.0, length(away));
    spot += normalize(away + 0.0001) * near * 0.3;

    // Petted, she fluffs up: a ripple leaves the hand and crosses her, and
    // lights her dust warm as it goes.
    float far = distance(position, uPetAt);
    float ring =
      exp(-pow((far - uPet * 2.6) / 0.3, 2.0)) * max(0.0, 1.0 - uPet / 1.3);
    float puff =
      smoothstep(0.0, 0.12, uPet) * pow(max(0.0, 1.0 - uPet / 1.5), 2.0);

    spot += aOut * (ring * 0.17 + puff * 0.05);

    // A few points let go as the ripple passes, rise like sparks and go
    // out; they are back in their place when the pet is over.
    float spark = step(0.972, fract(aSeed.x * 91.7 + aSeed.y * 13.3));
    float rising = step(uPet, 1.9);
    float lift = clamp((uPet - far / 2.6) / 1.25, 0.0, 1.0) * rising;
    float high = 0.45 + 0.5 * fract(aSeed.z * 57.3);

    spot.y += spark * lift * high;
    spot.x += spark * lift * sin(lift * 7.0 + aSeed.z * 20.0) * 0.07;

    // Arriving, every point comes from its own way out, like gathered dust.
    float reach = 1.0 + 1.0 * fract(aSeed.x * 13.7 + aSeed.y * 7.1);
    spot += aSeed * uBurst * reach;
    spot.y -= uBurst * uBurst * 0.5;

    vec4 seen = modelViewMatrix * vec4(spot, 1.0);
    float glow = ring + spark * lift * (1.0 - lift) * 4.0;

    gl_Position = projectionMatrix * seen;
    gl_PointSize =
      aSize * (1.0 + uBurst * 0.8 + min(1.0, glow) * 0.9) * uHeight /
      (0.4618 * -seen.z);
    vColor = aColor + vec3(1.0, 0.6, 0.32) * min(1.0, glow) * 0.55;

    // Thrown dust thins out towards the edge of what is drawn, so the box
    // it is drawn in never shows.
    vec2 onPage = abs(gl_Position.xy / gl_Position.w);
    float atEdge = smoothstep(0.45, 1.0, length(onPage));

    vFade = (1.0 - uBurst * 0.45) * (1.0 - atEdge * min(1.0, uBurst * 5.0));
    // A spark goes out at the top of its rise, and comes back on in place.
    vFade *= mix(
      1.0,
      rising > 0.5
        ? 1.0 - smoothstep(0.55, 1.0, lift)
        : smoothstep(1.9, 2.3, uPet),
      spark
    );
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;

  void main() {
    float glow = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));

    gl_FragColor = vec4(vColor * glow * vFade, glow * vFade);
  }
`;

/** Between her eyes, in the space of the cloud. */
const BROW = new Vector3(0, 0.55, 0.6);

/** The area of a part as it sits on her, to give it its share of points. */
const areaOf = (mesh: Mesh): number => {
  const spots = mesh.geometry.getAttribute('position');
  const order = mesh.geometry.getIndex();
  const count = order ? order.count : spots.count;
  const [one, two, three] = [new Vector3(), new Vector3(), new Vector3()];
  let area = 0;

  for (let index = 0; index < count; index += 3) {
    const at = (corner: number) => (order ? order.getX(corner) : corner);

    one.fromBufferAttribute(spots, at(index)).applyMatrix4(mesh.matrixWorld);
    two
      .fromBufferAttribute(spots, at(index + 1))
      .applyMatrix4(mesh.matrixWorld);
    three
      .fromBufferAttribute(spots, at(index + 2))
      .applyMatrix4(mesh.matrixWorld);
    area += two.sub(one).cross(three.sub(one)).length() / 2;
  }

  return area;
};

/**
 * Ravenna as a cloud of points of light that take her shape from the 3D
 * model: her outline lit, pink on one side and blue on the other, and her
 * eyes. She comes in as dust that gathers; the pointer parts her, and a
 * pet fluffs her up: a warm ripple crosses her from the hand, and a few
 * sparks rise from her.
 */
const RavennaParticles = ({ active, petted, onSettled }: LateLookProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<(arriving: boolean) => void>(() => undefined);
  const petRef = useRef<() => void>(() => undefined);
  const settledRef = useRef(onSettled);

  useEffect(() => {
    settledRef.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    activeRef.current = active;

    if (active) {
      wakeRef.current(true);
    }
  }, [active]);

  useEffect(() => {
    if (petted) {
      petRef.current();
    }
  }, [petted]);

  useEffect(() => {
    const holder = holderRef.current;

    if (!holder) {
      return;
    }

    let renderer: WebGLRenderer;

    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // No 3D on this device: the other looks carry on without her.
      settledRef.current(false);

      return;
    }

    const scene = new Scene();
    const camera = catCamera(1);
    const { cat } = bareCat();
    // A small screen shows her small: fewer points are enough there.
    const share = window.matchMedia('(max-width: 860px)').matches ? 0.45 : 1;
    const positions: number[] = [];
    const colours: number[] = [];
    const seeds: number[] = [];
    const outs: number[] = [];
    const sizes: number[] = [];
    const spot = new Vector3();
    const out = new Vector3();
    const local = new Vector3();
    const onScreen = new Vector3();
    const way = new Vector3();
    const tint = new Color();
    const rimPink = new Color(0xff4d79);
    const rimCool = new Color(0x8ea2ff);
    const core = new Color(0x342d4a);
    const palette = {
      amber: new Color(0xffc531),
      brown: new Color(0x8a4a18),
      pink: new Color(0xff7d9c),
      whisker: new Color(0xd9d3e6),
    };

    cat.updateMatrixWorld(true);

    // A picture of her from the front, taken once: it tells which points
    // are hidden behind another part, and which are on her outline.
    const mask = new WebGLRenderTarget(MASK, MASK);
    const seenFrom = catCamera(1);
    const depths = new Uint8Array(MASK * MASK * 4);
    const maskScene = new Scene();
    const depthPaint = new ShaderMaterial({
      vertexShader: DEPTH_VERTEX,
      fragmentShader: DEPTH_FRAGMENT,
    });
    const parts = meshesOf(cat);

    parts.forEach((mesh) => {
      const kind = kindOf(mesh);

      mesh.visible = kind !== 'shadow' && kind !== 'whisker';
    });
    maskScene.add(cat);
    maskScene.overrideMaterial = depthPaint;
    seenFrom.updateMatrixWorld(true);
    renderer.setRenderTarget(mask);
    renderer.render(maskScene, seenFrom);
    renderer.readRenderTargetPixels(mask, 0, 0, MASK, MASK, depths);
    renderer.setRenderTarget(null);
    mask.dispose();
    depthPaint.dispose();

    /** How far the nearest part is at a dot of the picture; nothing, 2. */
    const depthAt = (x: number, y: number): number => {
      const at = (Math.round(y) * MASK + Math.round(x)) * 4;

      return x < 0 || y < 0 || x >= MASK || y >= MASK || depths[at + 3] === 0
        ? 2
        : depths[at] / 255 + depths[at + 1] / 65025;
    };
    /** Scatters the points of one part of her. */
    const scatter = (mesh: Mesh) => {
      const kind = kindOf(mesh);

      if (kind === 'shadow') {
        return;
      }

      const sampler = new MeshSurfaceSampler(mesh).build();
      const facing = new Matrix3().getNormalMatrix(mesh.matrixWorld);
      const dense = kind === 'fur' ? 1 : kind === 'whisker' ? 30 : 5;
      const count = Math.round(areaOf(mesh) * DENSITY * dense * share);

      for (let index = 0; index < count; index += 1) {
        sampler.sample(local, out);
        spot.copy(local).applyMatrix4(mesh.matrixWorld);
        out.applyMatrix3(facing).normalize();

        // Where the point falls in the picture of her, and how far it is.
        onScreen.copy(spot).project(seenFrom);

        const x = (onScreen.x * 0.5 + 0.5) * MASK;
        const y = (onScreen.y * 0.5 + 0.5) * MASK;
        const far =
          (-onScreen.copy(spot).applyMatrix4(seenFrom.matrixWorldInverse).z -
            6) /
          5;
        const reach = Math.hypot(out.x, out.y) || 1;
        // On her outline: a little further out there is nothing of her.
        const outline =
          depthAt(x + (out.x / reach) * 7, y + (out.y / reach) * 7) === 2;

        // What is behind another part of her, or looks away, is not drawn.
        if (
          kind !== 'whisker' &&
          (out.z < -0.3 || far > depthAt(x, y) + 0.012)
        ) {
          continue;
        }

        let size = 0.02 + Math.random() * 0.02;

        if (kind === 'eye') {
          // The slit stays dark; her right eye keeps its two specks.
          if (Math.abs(local.x) < 0.034 && local.z > 0) {
            continue;
          }

          const speck =
            spot.x < 0 &&
            Math.min(
              Math.hypot(local.x + 0.09, local.y + 0.055),
              Math.hypot(local.x + 0.045, local.y + 0.105),
            ) < 0.032;

          tint.copy(speck ? palette.brown : palette.amber);
          size = 0.034;
        } else if (kind === 'pink' || kind === 'leather') {
          tint.copy(palette.pink).multiplyScalar(kind === 'pink' ? 0.8 : 0.6);
        } else if (kind === 'whisker') {
          tint.copy(palette.whisker).multiplyScalar(0.7);
          size = 0.016;
        } else {
          // Her outline is lit, pink on one side and blue on the other; the
          // edges inside her only hint at her shape, and what faces the
          // camera stays dark, as black fur does.
          const edge = (1 - Math.abs(out.z)) ** 1.6 * (outline ? 1 : 0.22);

          tint
            .copy(core)
            .lerp(out.x < 0 ? rimPink : rimCool, edge)
            .multiplyScalar(0.4 + edge * 0.95);
        }

        positions.push(spot.x, spot.y, spot.z);
        colours.push(tint.r, tint.g, tint.b);
        // Its own way to go when she is thrown: any, in a ball around her.
        way
          .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(0.35 + Math.random() * 0.65);
        seeds.push(way.x, way.y, way.z);
        // Her fur fluffs up when she is petted; her whiskers and her eyes
        // hardly move.
        out.multiplyScalar(kind === 'whisker' ? 0 : kind === 'eye' ? 0.25 : 1);
        outs.push(out.x, out.y, out.z);
        sizes.push(size);
      }
    };

    const dust = new BufferGeometry();
    const uniforms = {
      uTime: { value: 0 },
      uBurst: { value: 1 },
      uHeight: { value: 1 },
      uPet: { value: PET },
      uPetAt: { value: new Vector3() },
      uPointer: { value: new Vector3(0, 0, 99) },
    };
    const cloud = new Points(
      dust,
      new ShaderMaterial({
        uniforms,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    const ray = new Raycaster();
    const wall = new Plane(new Vector3(0, 0, 1), -0.35);
    const where = new Vector2();
    const lean = { x: 0, want: 0 };
    let frame = 0;
    let scattering = 0;
    let thrownAt = -Infinity;
    let pettedAt = -Infinity;
    // Where a hand was last on her, and when: a tap is gone before its pet.
    const touched = { at: new Vector3(), when: -Infinity };

    cloud.frustumCulled = false;
    scene.add(cloud);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    holder.append(renderer.domElement);

    const fit = () => {
      const { width, height } = holder.getBoundingClientRect();

      if (width && height) {
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        uniforms.uHeight.value = height * renderer.getPixelRatio();
      }
    };
    const draw = (now: number) => {
      // She gathers from dust, fast at first and gently at the end.
      const burst = Math.max(0, 1 - (now - thrownAt) / 1000 / GATHER) ** 2.4;

      lean.x += (lean.want - lean.x) * 0.06;
      cloud.rotation.y = -0.14 + Math.sin(now / 2100) * 0.1 + lean.x * 0.3;
      uniforms.uTime.value = now / 1000;
      uniforms.uBurst.value = burst;
      uniforms.uPet.value = Math.min(PET, (now - pettedAt) / 1000);
      renderer.render(scene, camera);
      frame = activeRef.current ? requestAnimationFrame(draw) : 0;
    };
    const wake = (arriving: boolean) => {
      // She comes in as dust that gathers.
      if (arriving) {
        thrownAt = performance.now();
      }

      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    const follow = (event: PointerEvent) => {
      const box = holder.getBoundingClientRect();

      where.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        -((event.clientY - box.top) / box.height) * 2 + 1,
      );

      if (Math.abs(where.x) > 1 || Math.abs(where.y) > 1) {
        uniforms.uPointer.value.set(0, 0, 99);
        lean.want = 0;

        return;
      }

      ray.setFromCamera(where, camera);

      if (ray.ray.intersectPlane(wall, spot)) {
        // The cloud is turned: the pointer goes into its own space.
        uniforms.uPointer.value.copy(cloud.worldToLocal(spot));
        touched.at.copy(uniforms.uPointer.value);
        touched.when = performance.now();
      }

      lean.want = where.x;
    };
    // Her points are scattered a part at a time, between two frames of the
    // page, and she is only said to be there once she has all of them.
    const scatterNext = () => {
      const next = parts.shift();

      if (next) {
        scatter(next);
        scattering = window.setTimeout(scatterNext, 0);

        return;
      }

      dust.setAttribute(
        'position',
        new BufferAttribute(new Float32Array(positions), 3),
      );
      dust.setAttribute(
        'aColor',
        new BufferAttribute(new Float32Array(colours), 3),
      );
      dust.setAttribute(
        'aSeed',
        new BufferAttribute(new Float32Array(seeds), 3),
      );
      dust.setAttribute('aOut', new BufferAttribute(new Float32Array(outs), 3));
      dust.setAttribute(
        'aSize',
        new BufferAttribute(new Float32Array(sizes), 1),
      );
      settledRef.current(true);
    };
    // A finger that lifts is no longer there to part her.
    const lift = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        uniforms.uPointer.value.set(0, 0, 99);
        lean.want = 0;
      }
    };
    const observer = new ResizeObserver(fit);

    wakeRef.current = wake;
    petRef.current = () => {
      pettedAt = performance.now();
      // The ripple leaves from under the hand; with no hand to go by, from
      // between her eyes.
      uniforms.uPetAt.value.copy(
        pettedAt - touched.when < 1500 ? touched.at : BROW,
      );
    };
    scattering = window.setTimeout(scatterNext, 0);
    fit();
    observer.observe(holder);
    window.addEventListener('pointermove', follow, { passive: true });
    // A tap is a pointer too, and may be the only one a phone ever sends.
    window.addEventListener('pointerdown', follow, { passive: true });
    window.addEventListener('pointerup', lift, { passive: true });
    window.addEventListener('pointercancel', lift, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(scattering);
      observer.disconnect();
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', lift);
      wakeRef.current = () => undefined;
      petRef.current = () => undefined;
      dust.dispose();
      cloud.material.dispose();
      meshesOf(cat).forEach((mesh) => mesh.geometry.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className='ravenna__solid' ref={holderRef} />;
};

export default RavennaParticles;
