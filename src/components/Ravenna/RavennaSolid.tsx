import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Scene,
  WebGLRenderer,
} from 'three';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { buildCat } from './catModel';

interface RavennaSolidProps {
  /** Whether she is the one on show: nothing is drawn while she is not. */
  active: boolean;
}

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
const RavennaSolid = ({ active }: RavennaSolidProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<() => void>(() => undefined);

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
      // No 3D on this device: the other two looks carry on without her.
      return;
    }

    const scene = new Scene();
    const camera = new PerspectiveCamera(26, 0.86, 0.1, 50);
    const { cat, head, tail, eyes, ears } = buildCat();
    const still = prefersReducedMotion();
    const look = { x: 0, y: 0, seen: false };
    let frame = 0;

    camera.position.set(0.16, 0.42, 8.4);
    camera.lookAt(0.16, 0.16, 0);
    cat.rotation.y = -0.14;
    scene.add(cat);
    // Black fur on a black page: a warm light in front, and two coloured ones
    // behind her that draw her outline.
    scene.add(new HemisphereLight(0xe6e9ff, 0x140b16, 1.25));

    const key = new DirectionalLight(0xfff1de, 3.2);
    const rim = new DirectionalLight(0xff4d79, 4.5);
    const cool = new DirectionalLight(0x7f9dff, 2.6);
    const fill = new PointLight(0xffffff, 3, 12);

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
        const rest = (index === 0 ? -1 : 1) * 0.24;

        eye.rotation.y += (rest + wantX * 0.3 - eye.rotation.y) * 0.16;
        eye.rotation.x += (wantY * 0.22 - eye.rotation.x) * 0.16;
      });

      if (!still) {
        const blink = time % 4.2 < 0.13 ? 0.06 : 1;
        // An ear flicks now and then, one after the other.
        const flick = Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;

        tail.rotation.z = Math.sin(time * 1.7) * 0.12;
        tail.rotation.x = Math.sin(time * 1.1) * 0.08;
        cat.scale.y = 1 + Math.sin(time * 1.4) * 0.008;
        ears[0].rotation.z = 0.36 + flick;
        ears[1].rotation.z =
          -0.36 - Math.max(0, Math.sin(time * 1.9 + 2) - 0.95) * 4;
        eyes.forEach((eye) => {
          eye.scale.y += (blink - eye.scale.y) * 0.45;
        });
      }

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
    };
    const observer = new ResizeObserver(fit);

    wakeRef.current = wake;
    fit();
    observer.observe(holder);
    window.addEventListener('pointermove', follow, { passive: true });
    wake();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', follow);
      wakeRef.current = () => undefined;
      dispose(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className='ravenna__solid' ref={holderRef} />;
};

export default RavennaSolid;
