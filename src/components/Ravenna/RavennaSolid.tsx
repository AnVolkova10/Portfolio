import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { buildCat, type FurPart } from './catModel';

interface RavennaSolidProps {
  /** Whether she is the one on show: nothing is drawn while she is not. */
  active: boolean;
  /** How many times she was petted: each one closes her eyes for a moment. */
  petted: number;
  /** Told once: whether this device can draw her. */
  onSettled: (drawn: boolean) => void;
}

/** How much of a hair's length its tip hangs by its own weight. */
const WEIGHT = -0.16;
const FUR_PARTS: FurPart[] = ['body', 'head', 'tail'];

const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

/** Frees what the graphics card keeps for a scene. */
const dispose = (scene: Scene): void => {
  scene.traverse((part) => {
    const mesh = part as {
      geometry?: { dispose: () => void };
      material?: { dispose: () => void };
    };

    mesh.geometry?.dispose();
    mesh.material?.dispose();
  });
};

/**
 * Ravenna in three dimensions. Her head and her eyes follow the pointer;
 * with nothing to follow she looks around, sways her tail and blinks.
 */
const RavennaSolid = ({ active, petted, onSettled }: RavennaSolidProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<() => void>(() => undefined);
  const petRef = useRef<() => void>(() => undefined);
  const settledRef = useRef(onSettled);

  useEffect(() => {
    settledRef.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    if (petted) {
      petRef.current();
    }
  }, [petted]);

  useEffect(() => {
    activeRef.current = active;

    if (active) {
      wakeRef.current();
    }
  }, [active]);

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
    const camera = new PerspectiveCamera(26, 0.86, 0.1, 50);
    // A small screen shows her small: a third of the fur is enough there.
    const share = window.matchMedia('(max-width: 860px)').matches ? 0.32 : 1;
    const { cat, head, tail, eyes, ears, fur, clock, grow } = buildCat(share);
    const still = prefersReducedMotion();
    const look = { x: 0, y: 0, seen: false };
    // Her fur lags behind what it grows on, and swings back: a spring for
    // each part, pulled by how fast the part turns and by the hand on her.
    const swing = {
      body: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
      head: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
      tail: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
    };
    const stroke = new Vector3();
    const before = { headX: 0, headY: 0, catY: -0.14, tailZ: 0 };
    let frame = 0;
    let growing = 0;
    let happyUntil = 0;

    FUR_PARTS.forEach((part) => fur[part].push.set(0, WEIGHT, 0));

    camera.position.set(0.16, 0.42, 8.4);
    camera.lookAt(0.16, 0.16, 0);
    cat.rotation.y = -0.14;
    scene.add(cat);
    // Black fur on a black page: a warm light in front, and two coloured ones
    // behind her that draw her outline.
    scene.add(new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.2));

    const key = new DirectionalLight(0xfff1de, 4.4);
    const rim = new DirectionalLight(0xff4d79, 2.8);
    const cool = new DirectionalLight(0x8fa6ee, 1.9);
    const fill = new PointLight(0xffffff, 2.4, 12);

    key.position.set(2.5, 3, 5);
    rim.position.set(-4, 2.5, -3.5);
    cool.position.set(4, 3, -3);
    fill.position.set(-0.5, -0.4, 3.2);
    scene.add(key, rim, cool, fill);

    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    holder.append(renderer.domElement);

    const fit = () => {
      const { width, height } = holder.getBoundingClientRect();

      if (width && height) {
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
    };
    const draw = (now: number) => {
      const time = now / 1000;
      // With nobody to follow, she looks around on her own.
      const wantX = look.seen ? look.x : Math.sin(time * 0.6) * 0.45;
      const wantY = look.seen ? look.y : Math.sin(time * 0.43) * 0.2;

      head.rotation.y += (wantX * 0.62 - head.rotation.y) * 0.09;
      head.rotation.x += (wantY * 0.34 - head.rotation.x) * 0.09;
      head.rotation.z = -head.rotation.y * 0.18;
      cat.rotation.y = -0.14 + head.rotation.y * 0.22;
      // Her eyes get there before her head does.
      eyes.forEach((eye, index) => {
        const rest = (index === 0 ? -1 : 1) * 0.26;

        eye.rotation.y += (rest + wantX * 0.3 - eye.rotation.y) * 0.16;
        eye.rotation.x += (wantY * 0.22 - eye.rotation.x) * 0.16;
      });

      if (!still) {
        // Petted, she keeps her eyes shut a moment longer than a blink.
        const blink = now < happyUntil || time % 4.2 < 0.13 ? 0.06 : 1;
        // An ear flicks now and then, one after the other.
        const flick = Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;

        tail.rotation.z = Math.sin(time * 1.7) * 0.12;
        tail.rotation.x = Math.sin(time * 1.1) * 0.08;
        cat.scale.y = 1 + Math.sin(time * 1.4) * 0.008;
        ears[0].rotation.z = 0.4 + flick;
        ears[1].rotation.z =
          -0.4 - Math.max(0, Math.sin(time * 1.9 + 2) - 0.95) * 4;
        eyes.forEach((eye) => {
          eye.scale.y += (blink - eye.scale.y) * 0.45;
        });

        // What pulls the fur of each part: the other way from where the
        // part is going, and the way of the hand that strokes her.
        const headTurn = head.rotation.y - before.headY;
        const headNod = head.rotation.x - before.headX;
        const catTurn = cat.rotation.y - before.catY;
        const tailTurn = tail.rotation.z - before.tailZ;

        swing.head.pull.set(-headTurn * 9, headNod * 9, 0);
        swing.body.pull.set(-(catTurn * 12 + headTurn * 2), 0, 0);
        swing.tail.pull.set(tailTurn * 14, -tailTurn * 10, 0);
        FUR_PARTS.forEach((part) => {
          const { at, speed, pull } = swing[part];

          pull.add(stroke).clampLength(0, 0.3);
          // Soft and heavy: it follows, and settles without bouncing.
          speed.x = (speed.x + (pull.x - at.x) * 0.06) * 0.72;
          speed.y = (speed.y + (pull.y - at.y) * 0.06) * 0.72;
          at.add(speed);
          fur[part].push.set(at.x, WEIGHT + at.y, 0);
        });
        stroke.multiplyScalar(0.86);
        clock.value = time;
      }

      before.headX = head.rotation.x;
      before.headY = head.rotation.y;
      before.catY = cat.rotation.y;
      before.tailZ = tail.rotation.z;

      renderer.render(scene, camera);
      frame = activeRef.current ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    const follow = (event: PointerEvent) => {
      const box = holder.getBoundingClientRect();

      look.x = clamp(
        (event.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2),
      );
      look.y = clamp(
        (event.clientY - (box.top + box.height * 0.3)) /
          (window.innerHeight / 2),
      );
      look.seen = true;

      // A hand going over her combs her fur its way.
      if (
        event.clientX > box.left &&
        event.clientX < box.right &&
        event.clientY > box.top &&
        event.clientY < box.bottom
      ) {
        stroke.x = clamp(stroke.x + event.movementX * 0.003);
        stroke.y = clamp(stroke.y - event.movementY * 0.003);
      }
    };
    const pet = () => {
      happyUntil = performance.now() + 900;
      // Her fur jumps under the hand.
      FUR_PARTS.forEach((part) => {
        swing[part].speed.y -= 0.03;
      });
    };
    const observer = new ResizeObserver(fit);

    // Her fur grows a part at a time, between two frames of the page, and
    // she is only said to be there once she has all of it.
    const growNext = () => {
      const next = grow.shift();

      if (next) {
        next();
        growing = window.setTimeout(growNext, 0);
      } else {
        settledRef.current(true);
      }
    };

    wakeRef.current = wake;
    petRef.current = pet;
    growing = window.setTimeout(growNext, 0);
    fit();
    observer.observe(holder);
    window.addEventListener('pointermove', follow, { passive: true });
    wake();

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(growing);
      observer.disconnect();
      window.removeEventListener('pointermove', follow);
      wakeRef.current = () => undefined;
      petRef.current = () => undefined;
      dispose(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className='ravenna__solid' ref={holderRef} />;
};

export default RavennaSolid;
